import { collection, doc, getDoc, onSnapshot, query, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import { openDatabaseSync } from 'expo-sqlite';
import { getFirebase } from '@/lib/firebase';
import { statuses, type Job } from '../jobs';
import { confirmedApproval, removedTickets, type Approval } from '../approvals';

function database() {
  const db = openDatabaseSync('field-service.db');
  db.execSync('CREATE TABLE IF NOT EXISTS cached_tickets (uid TEXT PRIMARY KEY, data TEXT NOT NULL)');
  db.execSync(`CREATE TABLE IF NOT EXISTS approval_notices (
    uid TEXT, ticketId TEXT, deviceName TEXT, siteName TEXT, dismissed INTEGER DEFAULT 0,
    PRIMARY KEY(uid, ticketId))`);
  return db;
}

let cache: ReturnType<typeof database> | undefined;

function unread(uid: string) {
  return cache!.getAllSync<Approval>(`SELECT ticketId, deviceName, siteName FROM approval_notices
    WHERE uid=? AND deviceName IS NOT NULL AND dismissed=0 ORDER BY rowid`, uid);
}

export function dismissApproval(uid: string, ticketId: string) {
  cache!.runSync('UPDATE approval_notices SET dismissed=1 WHERE uid=? AND ticketId=?', uid, ticketId);
  return unread(uid);
}

// The list and detail screen can observe the same removal at the same time.
const lookups = new Map<string, Promise<void>>();

async function checkApproval(uid: string, ticketId: string) {
  const db = getFirebase()!.db;
  const result = await getDoc(doc(db, 'tickets', ticketId));
  if (result.metadata.fromCache) return;
  const notice = confirmedApproval(uid, ticketId, result.data());
  if (notice) {
    cache!.runSync('UPDATE approval_notices SET deviceName=?, siteName=? WHERE uid=? AND ticketId=?',
      notice.deviceName, notice.siteName, uid, ticketId);
  } else {
    cache!.runSync('DELETE FROM approval_notices WHERE uid=? AND ticketId=? AND deviceName IS NULL', uid, ticketId);
  }
}

function refreshNotices(uid: string, notify: (items: Approval[], checking: string[]) => void, fail: () => void) {
  const pending = cache!.getAllSync<{ ticketId: string }>(
    'SELECT ticketId FROM approval_notices WHERE uid=? AND deviceName IS NULL', uid);
  const checking = new Set(pending.map(row => row.ticketId));
  notify(unread(uid), [...checking]);
  for (const ticketId of checking) {
    const key = JSON.stringify([uid, ticketId]);
    if (!lookups.has(key)) {
      lookups.set(key, checkApproval(uid, ticketId).finally(() => lookups.delete(key)));
    }
    void lookups.get(key)!.then(() => {
      checking.delete(ticketId);
      notify(unread(uid), [...checking]);
    }).catch(fail);
  }
}

function cachedJobs(uid: string): Job[] {
  cache ??= database();
  const row = cache.getFirstSync<{ data: string }>('SELECT data FROM cached_tickets WHERE uid = ?', uid);
  return row ? JSON.parse(row.data) : [];
}

function readJob(snapshot: QueryDocumentSnapshot): Job {
  const data = snapshot.data();
  const job: Job = {
    id: snapshot.id, deviceName: data.deviceName, description: data.description,
    siteName: data.siteName, status: data.status, location: data.location,
    assignedAt: data.assignedAt.toMillis(), slaDeadline: data.slaDeadline.toMillis(),
    createdAt: data.createdAt.toMillis(), slaMinutes: data.slaMinutes, currentReportId: data.currentReportId,
  };
  return job;
}

export function watchJobs(uid: string, update: (jobs: Job[], online: boolean) => void,
  fail: (message: string) => void, notices: (items: Approval[], checking: string[]) => void) {
  const db = getFirebase()!.db;
  const mine = query(collection(db, 'tickets'), where('assignedTo', '==', uid),
    where('status', 'in', Object.keys(statuses)));
  let revision = 0;
  let last: Job[] = [];
  try {
    last = cachedJobs(uid);
    notices(unread(uid), []);
  } catch {
    fail('Không đọc được bộ nhớ đệm.');
  }
  const stop = onSnapshot(mine, { includeMetadataChanges: true }, async snapshot => {
    const current = ++revision;
    // Memory-only snapshots may be incomplete immediately after login or reconnect.
    if (snapshot.metadata.fromCache) return update(last, false);
    try {
      const jobs = snapshot.docs.map(readJob);
      // Save candidates before replacing the cache so an interrupted lookup can resume on reconnect.
      cache ??= database();
      for (const id of removedTickets(last, jobs)) {
        cache.runSync('INSERT OR IGNORE INTO approval_notices(uid,ticketId) VALUES (?,?)', uid, id);
      }
      refreshNotices(uid, (items, checking) => {
        if (current === revision) notices(items, checking);
      }, () => { if (current === revision) fail('Không kiểm tra được kết quả nghiệm thu.'); });
      last = [...jobs].sort((a, b) => b.assignedAt - a.assignedAt);
      update(last, true);

      // A slow or inaccessible report should never delay an incoming assignment.
      const reports = snapshot.docs.flatMap((ticket, index) => {
        const { currentReportId } = ticket.data();
        const job = jobs[index];
        if (job.status !== 'REJECTED' || !currentReportId) return [];
        return [getDoc(doc(db, 'reports', currentReportId)).then(report => ({
          ...job, rejectReason: report.data()?.rejectReason,
        }))];
      });
      if (reports.length) {
        const results = await Promise.allSettled(reports);
        if (current !== revision) return;
        const reviewed = new Map<string, Job>();
        for (const result of results) {
          if (result.status === 'fulfilled') reviewed.set(result.value.id, result.value);
          else fail('Không tải được lý do cần làm lại.');
        }
        last = last.map(job => reviewed.get(job.id) ?? job);
        update(last, true);
      }
      cache ??= database();
      await cache.runAsync('INSERT OR REPLACE INTO cached_tickets (uid, data) VALUES (?, ?)', uid, JSON.stringify(last));
    } catch {
      if (current === revision) fail('Không đồng bộ được công việc.');
    }
  }, () => {
    revision++;
    update([], false);
    fail('Không tải được công việc.');
  });
  return () => { revision++; stop(); };
}
