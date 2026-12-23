import { useEffect, useReducer, useState } from 'react';
import { getFirebase } from '@/lib/firebase';
import { useQueue } from '@/features/sync-queue';
import { watchJobs } from '../services/ticketService';
import type { Job } from '../jobs';
import type { Approval } from '../approvals';

export function useTicket(id: string) {
  const uid = getFirebase()?.auth.currentUser?.uid;
  const [job, setJob] = useState<Job | null>();
  const [approval, setApproval] = useState<Approval>();
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [attempt, retry] = useReducer(n => n + 1, 0);
  useEffect(() => {
    if (!uid) return;
    return watchJobs(uid, jobs => {
      setError('');
      setJob(jobs.find(item => item.id === id) ?? null);
    }, setError, (items, pending) => {
      setApproval(items.find(item => item.ticketId === id));
      setChecking(pending.includes(id));
    });
  }, [uid, id, attempt]);
  const work = job && job.id === id && uid ? { ...job, uid } : null;
  return { work, approval, queue: useQueue(work), error, retry, loading: !!uid && (job === undefined || checking) };
}
