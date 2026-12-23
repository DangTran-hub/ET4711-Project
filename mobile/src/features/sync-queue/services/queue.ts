import { randomUUID } from 'expo-crypto';
import { openDatabaseSync } from 'expo-sqlite';
import { PHOTO_MAX_PER_PHASE, PHOTO_MIN_PER_PHASE } from '@/config/constants';
import type { Point } from '@/utils/haversine';
import { canWork, retryCheckInSql, retryPhotoSql } from '../policy';

export type Capture = { location: Point; accuracy: number; mockLocationDetected: boolean; capturedAt: string };
export type Phase = 'BEFORE' | 'AFTER';
export type Photo = Capture & {
  phase: Phase; photoId: string; heading: number | null; source: 'IN_APP_CAMERA';
  storagePath: string; sha256: string; sizeBytes: number; deviceId: string;
};
export type Work = { uid: string; id: string; status: string; currentReportId: string | null };
export type Item = {
  id: string; ticketId: string; uid: string; type: 'CHECK_IN' | 'UPLOAD_PHOTO' | 'SUBMIT_REPORT';
  status: string; payload: string; attemptCount: number; nextRetryAt: number; lastErrorCode: string | null;
};
type Local = { path: string; metadata: string; reportDraftId: string };

function open() {
  const db = openDatabaseSync('field-service.db');
  db.execSync(`
    CREATE TABLE IF NOT EXISTS sync_queue (
      seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE, uid TEXT, ticketId TEXT, type TEXT,
      payload TEXT, status TEXT, attemptCount INTEGER, lastErrorCode TEXT, createdAt INTEGER,
      nextRetryAt INTEGER, delayed INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS local_photos (
      photoId TEXT PRIMARY KEY, uid TEXT, ticketId TEXT, reportDraftId TEXT,
      path TEXT, sha256 TEXT, metadata TEXT, status TEXT);
    CREATE INDEX IF NOT EXISTS queue_ready ON sync_queue(uid, nextRetryAt, seq)
      WHERE status IN ('PENDING','FAILED_RETRYABLE');
    CREATE INDEX IF NOT EXISTS queue_unfinished ON sync_queue(uid, ticketId, seq) WHERE status!='DONE';
    UPDATE sync_queue SET status='PENDING' WHERE status='SYNCING';
  `);
  return db;
}
let connection: ReturnType<typeof open>;
export const database = () => connection ??= open();
const listeners = new Set<() => void>();
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
let revision = 0;
export function changed() { revision++; listeners.forEach(fn => fn()); }
export const snapshot = () => revision;
export function queuedTasks(uid: string) {
  return database().getAllSync<Pick<Item, 'ticketId' | 'type' | 'status' | 'lastErrorCode'>>(
    "SELECT ticketId,type,status,lastErrorCode FROM sync_queue WHERE uid=? AND status!='DONE' ORDER BY seq", uid);
}
export let offline = false;
export function connectivity(value: boolean) { offline = value; changed(); }

export function retryNetworkCheckIn(uid: string, ticketId: string) {
  retryTask(uid, ticketId, retryCheckInSql);
}

export function retryPhoto(work: Pick<Work, 'uid' | 'id'>) {
  const db = database();
  const { uid, id } = work;
  db.withTransactionSync(() => {
    const failed = db.getFirstSync<Item>(`SELECT * FROM sync_queue WHERE uid=? AND ticketId=?
      AND type='SUBMIT_REPORT' AND status='FAILED_PERMANENT' AND lastErrorCode IN ('INVALID_BODY','PHOTO_HASH_MISMATCH')`, uid, id);
    if (!failed) return resetTask(uid, id, retryPhotoSql);

    // Storage objects are immutable. Replace only this rejected payload's
    // photo IDs, retaining its report ID, original files, hashes and timestamps.
    const report = JSON.parse(failed.payload);
    for (const photo of report.photos as Photo[]) {
      const oldId = photo.photoId;
      photo.photoId = randomUUID();
      photo.storagePath = 'reports/' + id + '/' + failed.id + '/' + photo.phase.toLowerCase() + '_' + photo.photoId + '.jpg';
      const local = db.runSync(`UPDATE local_photos SET photoId=?, metadata=?
        WHERE uid=? AND ticketId=? AND reportDraftId=? AND photoId=? AND status='SUBMITTED'`,
        photo.photoId, JSON.stringify(photo), uid, id, failed.id, oldId);
      const upload = db.runSync(`UPDATE sync_queue SET id=?, status='PENDING', attemptCount=0, nextRetryAt=0,
        lastErrorCode=NULL WHERE uid=? AND ticketId=? AND id=? AND type='UPLOAD_PHOTO' AND status='DONE'`,
        photo.photoId, uid, id, oldId);
      if (local.changes !== 1 || upload.changes !== 1) throw Error();
    }
    db.runSync(`UPDATE sync_queue SET payload=?, status='PENDING', attemptCount=0,
      nextRetryAt=0, lastErrorCode=NULL WHERE id=?`, JSON.stringify(report), failed.id);
  });
  changed();
}

function retryTask(uid: string, ticketId: string, sql: string) {
  database().withTransactionSync(() => resetTask(uid, ticketId, sql));
  changed();
}

// Inside the caller's transaction, preserve the original event IDs, paths and GPS evidence.
function resetTask(uid: string, ticketId: string, sql: string) {
  const db = database();
  if (!db.runSync(sql, uid, ticketId).changes) return;
  db.runSync("UPDATE sync_queue SET status='PENDING' WHERE uid=? AND ticketId=? AND status='BLOCKED'",
    uid, ticketId);
}

export function state(work: Work) {
  const { uid, id, status, currentReportId } = work;
  const rows = database().getAllSync<Item>(
    'SELECT * FROM sync_queue WHERE uid=? AND ticketId=? ORDER BY seq', uid, id);
  const failed = rows.find(r => r.status === 'FAILED_PERMANENT');
  const checked = rows.some(r => r.type === 'CHECK_IN');
  const last = rows.filter(r => r.type === 'SUBMIT_REPORT').at(-1);
  const submitted = !!last && !(status === 'REJECTED' && last.id === currentReportId && last.status === 'DONE');
  const photos = database().getAllSync<Local>(
    "SELECT * FROM local_photos WHERE uid=? AND ticketId=? AND status='DRAFT' ORDER BY rowid", uid, id)
    .map(row => ({ ...row, photo: JSON.parse(row.metadata) as Photo }));
  const retry = failed?.type === 'CHECK_IN' &&
    ['OUT_OF_GEOFENCE', 'GPS_ACCURACY_TOO_LOW'].includes(failed.lastErrorCode ?? '');
  const repairReport = failed?.type === 'SUBMIT_REPORT' &&
    ['INVALID_BODY', 'PHOTO_HASH_MISMATCH'].includes(failed.lastErrorCode ?? '');
  return { failed, retry, repairReport, submitted, photos, pending: rows.some(r => r.status !== 'DONE'),
    working: canWork(status, checked, submitted, !!failed, failed?.type) };
}

function enqueue(work: Work, type: Item['type'], id: string, payload: object) {
  database().runSync(`INSERT INTO sync_queue
    (uid,ticketId,type,id,payload,status,attemptCount,createdAt,nextRetryAt,delayed)
    VALUES (?,?,?,?,?,'PENDING',0,?,0,?)`, work.uid, work.id, type, id, JSON.stringify(payload), Date.now(), Number(offline));
}

export function start(work: Work, fix: Capture) {
  const db = database();
  db.withTransactionSync(() => {
    const { retry, failed, working, submitted } = state(work);
    if (work.status !== 'ASSIGNED' || working || (submitted && !retry) || (failed && (!retry || offline))) throw Error();
    if (retry) {
      db.runSync("UPDATE local_photos SET status='STALE' WHERE uid=? AND ticketId=?", work.uid, work.id);
      db.runSync("DELETE FROM sync_queue WHERE uid=? AND ticketId=? AND status IN ('FAILED_PERMANENT','BLOCKED')",
        work.uid, work.id);
    }
    const clientEventId = randomUUID();
    enqueue(work, 'CHECK_IN', clientEventId, { ...fix, clientEventId });
  });
  changed();
}

export function savePhoto(work: Work, path: string, photo: Omit<Photo, 'storagePath'>) {
  const db = database();
  db.withTransactionSync(() => {
    const { photos, working } = state(work);
    if (!working || photos.filter(p => p.photo.phase === photo.phase).length >= PHOTO_MAX_PER_PHASE) throw Error();
    const draft = photos[0]?.reportDraftId ?? randomUUID();
    const storagePath = 'reports/' + work.id + '/' + draft + '/' + photo.phase.toLowerCase() + '_' + photo.photoId + '.jpg';
    db.runSync("INSERT INTO local_photos VALUES (?,?,?,?,?,?,?,'DRAFT')", photo.photoId, work.uid, work.id,
      draft, path, photo.sha256, JSON.stringify({ ...photo, storagePath }));
    enqueue(work, 'UPLOAD_PHOTO', photo.photoId, { path });
  });
  changed();
}

export function submit(work: Work, note: string) {
  const db = database();
  db.withTransactionSync(() => {
    const { photos, working } = state(work);
    if (!working || ['BEFORE', 'AFTER'].some(phase =>
      photos.filter(p => p.photo.phase === phase).length < PHOTO_MIN_PER_PHASE)) throw Error();
    resetTask(work.uid, work.id, retryPhotoSql);
    const clientReportId = photos[0].reportDraftId;
    enqueue(work, 'SUBMIT_REPORT', clientReportId, { clientReportId, ticketId: work.id, note: note.trim() || null,
      completedAt: new Date().toISOString(), photos: photos.map(p => p.photo) });
    db.runSync("UPDATE local_photos SET status='SUBMITTED' WHERE reportDraftId=?", clientReportId);
  });
  changed();
}
