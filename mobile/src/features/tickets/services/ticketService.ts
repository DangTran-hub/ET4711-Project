import { collection, doc, getDoc, onSnapshot, query, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import { openDatabaseSync } from 'expo-sqlite';
import { getFirebase } from '@/lib/firebase';
import { statuses, type Job } from '../jobs';

function database() {
  const db = openDatabaseSync('field-service.db');
  db.execSync('CREATE TABLE IF NOT EXISTS cached_tickets (uid TEXT PRIMARY KEY, data TEXT NOT NULL)');
  return db;
}

let cache: ReturnType<typeof database> | undefined;

function cachedJobs(uid: string): Job[] {
  cache ??= database();
  const row = cache.getFirstSync<{ data: string }>('SELECT data FROM cached_tickets WHERE uid = ?', uid);
  return row ? JSON.parse(row.data) : [];
}

export function queuedTasks(jobs: Job[]) {
  if (!cache?.getFirstSync("SELECT 1 FROM sqlite_master WHERE type='table' AND name='sync_queue'")) {
    return [];
  }
  const mine = new Set(jobs.map(job => job.id));
  return cache.getAllSync<{ ticketId: string; status: string }>(
    "SELECT ticketId, status FROM sync_queue WHERE status != 'DONE' ORDER BY seq"
  ).filter(task => mine.has(task.ticketId));
}

function readJob(snapshot: QueryDocumentSnapshot): Job {
  const data = snapshot.data();
  const job: Job = {
    id: snapshot.id, deviceName: data.deviceName, description: data.description,
    siteName: data.siteName, status: data.status, location: data.location,
    assignedAt: data.assignedAt.toMillis(), slaDeadline: data.slaDeadline.toMillis(),
  };
  return job;
}

export function watchJobs(uid: string, update: (jobs: Job[], online: boolean) => void,
  fail: (message: string) => void) {
  const db = getFirebase()!.db;
  const mine = query(collection(db, 'tickets'), where('assignedTo', '==', uid),
    where('status', 'in', Object.keys(statuses)));
  let revision = 0;
  let last: Job[] = [];
  try {
    last = cachedJobs(uid);
  } catch {
    fail('Không đọc được bộ nhớ đệm.');
  }
  const stop = onSnapshot(mine, { includeMetadataChanges: true }, async snapshot => {
    const current = ++revision;
    // Memory-only snapshots may be incomplete immediately after login or reconnect.
    if (snapshot.metadata.fromCache) return update(last, false);
    try {
      const jobs = snapshot.docs.map(readJob);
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
