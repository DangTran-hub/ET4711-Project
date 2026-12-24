import { useTicketNotifications } from '@/features/auth';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { observeDuty, trackShift, writeDuty, type Fix } from '../services/dutyService';
import { dismissApproval, watchJobs } from '../services/ticketService';
import type { Approval } from '../approvals';
import { statuses, type Job, type Status } from '../jobs';
import { queuedTasks, retryNetworkCheckIn, retryPhoto, runWorker, subscribe } from '@/features/sync-queue';

export function useMyTickets(uid: string) {
  const [jobs, setJobs] = useState<Job[]>();
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [queue, setQueue] = useState<ReturnType<typeof queuedTasks>>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState('');
  const [online, setOnline] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const push = useTicketNotifications(uid, active, online, jobs);
  const [duty, setDuty] = useState<boolean>();
  const [saving, setSaving] = useState(false);
  const [fix, setFix] = useState<Fix>();
  const [gpsError, setGpsError] = useState(false);
  const [filter, setFilter] = useState<Status>();

  useEffect(() => runWorker(uid), [uid]);
  const refreshQueue = useCallback(() => {
    try {
      setQueue(queuedTasks(uid));
      setQueueError('');
    } catch {
      setQueueError('Không đọc được hàng đợi trên thiết bị.');
    } finally {
      setQueueLoading(false);
    }
  }, [uid]);
  useEffect(() => {
    const unsubscribe = subscribe(refreshQueue);
    const frame = requestAnimationFrame(refreshQueue);
    return () => { cancelAnimationFrame(frame); unsubscribe(); };
  }, [refreshQueue]);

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
      setOnline(connected);
      if (!connected) setFix(undefined);
    }, setError, setApprovals);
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

  function retryUpload(id: string) {
    try {
      retryPhoto({ uid, id });
    } catch {
      setQueueError('Không thể gửi lại ảnh. Vui lòng thử lại.');
    }
  }

  function retryCheckIn(ticketId: string) {
    try {
      retryNetworkCheckIn(uid, ticketId);
    } catch {
      setQueueError('Không thể gửi lại xác nhận. Vui lòng thử lại.');
    }
  }

  function dismissNotice() {
    try {
      if (approvals.length) setApprovals(dismissApproval(uid, approvals[0].ticketId));
    } catch {
      setError('Không lưu được trạng thái thông báo.');
    }
  }

  return {
    summary: (['ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW'] as const).map(status => ({
      label: statuses[status], count: jobs?.filter(job => job.status === status).length,
    })),
    approval: approvals[0], dismissNotice,
    jobs, visible: jobs?.filter(job => !filter || job.status === filter),
    queueLoading, queueError, refreshQueue, retryCheckIn, retryUpload,
    filter, setFilter, queue,
    push, online, error, retry: () => { setError(''); setAttempt(value => value + 1); },
    duty, toggle, disabled: !online || saving || duty === undefined, fix, gpsError,
  };
}
