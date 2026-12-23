import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { getBytes, getStorage, ref, uploadBytes } from 'firebase/storage';
import { PHOTO_MAX_BYTES, SYNC_MAX_ATTEMPTS, SYNC_RETRY_BACKOFF_S } from '@/config/constants';
import { post } from '@/lib/apiClient';
import { getFirebase } from '@/lib/firebase';
import { sha256 } from '@/utils/hash';
import { readPhoto } from './photoFile';
import { nextTaskSql, retryDelay, type Failure } from '../policy';
import { changed, connectivity, database, offline, subscribe, type Item } from './queue';

async function send(row: Item & { delayed: number }) {
  const payload = JSON.parse(row.payload);
  if (row.type !== 'UPLOAD_PHOTO') {
    const path = row.type === 'CHECK_IN' ? '/tickets/' + encodeURIComponent(row.ticketId) + '/check-in' : '/reports';
    const response = await post(row.uid, path, { ...payload, wasDelayedOffline: !!row.delayed });
    if (row.type === 'CHECK_IN') {
      const result = await response.json().catch(() => null);
      if (result?.ticketId !== row.ticketId || result.status !== 'IN_PROGRESS') {
        throw Object.assign(Error(), { code: 'NETWORK' });
      }
    }
    return;
  }
  const local = database().getFirstSync<{ metadata: string }>(
    'SELECT metadata FROM local_photos WHERE photoId=? AND uid=?', row.id, row.uid)!;
  const photo = JSON.parse(local.metadata);
  const object = ref(getStorage(getFirebase()!.auth.app), photo.storagePath);
  try {
    // React Native cannot construct Firebase's multipart Blob from a typed array.
    const blob = await readPhoto(payload.path, photo);
    try {
      const result = await uploadBytes(object, blob, { contentType: 'image/jpeg' });
      if (result.metadata.size !== photo.sizeBytes) throw Object.assign(Error(), { code: 'PHOTO_HASH_MISMATCH' });
    } finally {
      if ('close' in blob && typeof blob.close === 'function') blob.close();
    }
  } catch (error) {
    // A previous upload may have succeeded immediately before a crash. Rules prohibit overwrites.
    if ((error as Failure).code !== 'storage/unauthorized') throw error;
    if (await sha256(await getBytes(object, PHOTO_MAX_BYTES)) !== photo.sha256) throw error;
  }
}

function recordFailure(row: Item, error: Failure) {
  const db = database();
  const attempts = row.attemptCount + 1;
  const delay = retryDelay(error, attempts, SYNC_MAX_ATTEMPTS, SYNC_RETRY_BACKOFF_S, Date.now());
  db.withTransactionSync(() => {
    if (offline) {
      db.runSync("UPDATE sync_queue SET status='PENDING', delayed=1 WHERE id=?", row.id);
      return;
    }
    db.runSync('UPDATE sync_queue SET status=?, attemptCount=?, lastErrorCode=?, nextRetryAt=? WHERE id=?',
      delay === null ? 'FAILED_PERMANENT' : 'FAILED_RETRYABLE', attempts, error.code ?? 'INTERNAL',
      Date.now() + (delay ?? 0), row.id);
    if (delay === null) db.runSync(
      "UPDATE sync_queue SET status='BLOCKED' WHERE uid=? AND ticketId=? AND status IN ('PENDING','FAILED_RETRYABLE')",
      row.uid, row.ticketId);
  });
}

export function runWorker(uid: string) {
  const db = database();
  let running = false;
  let stopped = false;
  let connected = false;
  let timer: ReturnType<typeof setTimeout>;
  async function drain() {
    if (running || stopped || !connected) return;
    running = true;
    clearTimeout(timer);
    try {
      while (!stopped && !offline && getFirebase()?.auth.currentUser?.uid === uid) {
        const row = db.getFirstSync<Item & { delayed: number }>(nextTaskSql, uid);
        if (!row) break;
        const wait = row.nextRetryAt - Date.now();
        if (wait > 0) {
          timer = setTimeout(drain, Math.min(wait, 2147483647));
          break;
        }
        db.runSync("UPDATE sync_queue SET status='SYNCING' WHERE id=?", row.id);
        changed();
        try {
          await send(row);
          db.runSync("UPDATE sync_queue SET status='DONE', lastErrorCode=NULL WHERE id=?", row.id);
        } catch (error) {
          const network = await NetInfo.fetch().catch(() => null);
          if (network?.isConnected === false || network?.isInternetReachable === false) update(false);
          recordFailure(row, error as Failure);
        }
        changed();
      }
    } finally { running = false; }
  }
  function update(online: boolean) {
    connected = online;
    if (!online) db.runSync("UPDATE sync_queue SET delayed=1 WHERE uid=? AND status!='DONE'", uid);
    connectivity(!online);
  }
  const unsubscribe = subscribe(drain);
  const network = NetInfo.addEventListener(s => update(s.isConnected !== false && s.isInternetReachable !== false));
  const app = AppState.addEventListener('change', s => { if (s === 'active') void drain(); });
  return () => { stopped = true; clearTimeout(timer); network(); unsubscribe(); app.remove(); };
}
