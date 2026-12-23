import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { observeDuty, trackShift, writeDuty, type Fix } from '../services/dutyService';
import { watchJobs } from '../services/ticketService';
import type { Job, Status } from '../jobs';
import { queuedTasks, retryNetworkCheckIn, runWorker, subscribe } from '@/features/sync-queue';

export function useMyTickets(uid: string) {
  const [jobs, setJobs] = useState<Job[]>();
  const [queue, setQueue] = useState<ReturnType<typeof queuedTasks>>([]);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [duty, setDuty] = useState<boolean>();
  const [saving, setSaving] = useState(false);
  const [fix, setFix] = useState<Fix>();
  const [gpsError, setGpsError] = useState(false);
  const [filter, setFilter] = useState<Status>();

  useEffect(() => runWorker(uid), [uid]);
  useEffect(() => subscribe(() => setQueue(queuedTasks(uid))), [uid]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setActive(state === 'active');
      if (state !== 'active') setFix(undefined);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!active) return;
    const stop = watchJobs(uid, (items, connected) => {
      setJobs(items);
      try {
        setQueue(queuedTasks(uid));
      } catch {
        setError('Không đọc được hàng đợi.');
      }
      setOnline(connected);
      if (!connected) setFix(undefined);
    }, setError);
    const unsubscribe = observeDuty(uid, enabled => {
      setDuty(enabled);
      if (!enabled) { setFix(undefined); setGpsError(false); }
    }, () => {
      setDuty(undefined);
      setError('Không tải được ca trực.');
    });
    return () => { stop(); unsubscribe(); };
  }, [uid, attempt, active]);

  useEffect(() => {
    if (!active || !online || !duty || saving) return;
    return trackShift(uid, value => { setFix(value); setGpsError(false); }, () => setGpsError(true));
  }, [uid, duty, active, online, saving, attempt]);

  async function toggle() {
    if (saving || !online || duty === undefined) return;
    setSaving(true);
    try {
      await writeDuty(uid, !duty);
    } catch {
      setError('Không cập nhật được ca trực.');
    } finally {
      setSaving(false);
    }
  }

  const retryable = queue.find(task => task.type === 'CHECK_IN' && task.lastErrorCode === 'NETWORK' &&
    (task.status === 'FAILED_RETRYABLE' || task.status === 'FAILED_PERMANENT'));
  function retryCheckIn() {
    if (!retryable) return;
    try {
      retryNetworkCheckIn(uid, retryable.ticketId);
    } catch {
      setError('Không thể gửi lại xác nhận. Vui lòng thử lại.');
    }
  }

  return {
    jobs, visible: jobs?.filter(job => !filter || job.status === filter),
    retryable, retryCheckIn,
    filter, setFilter, queue,
    online, error, retry: () => { setError(''); setAttempt(value => value + 1); },
    duty, toggle, disabled: !online || saving || duty === undefined, fix, gpsError,
  };
}
