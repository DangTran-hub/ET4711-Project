import { useEffect, useReducer, useState } from 'react';
import { getFirebase } from '@/lib/firebase';
import { useQueue } from '@/features/sync-queue';
import { watchJobs } from '../services/ticketService';
import type { Job } from '../jobs';

export function useTicket(id: string) {
  const uid = getFirebase()?.auth.currentUser?.uid;
  const [job, setJob] = useState<Job | null>();
  const [error, setError] = useState('');
  const [attempt, retry] = useReducer(n => n + 1, 0);
  useEffect(() => {
    if (!uid) return;
    return watchJobs(uid, jobs => {
      setError('');
      setJob(jobs.find(item => item.id === id) ?? null);
    }, setError);
  }, [uid, id, attempt]);
  const work = job && job.id === id && uid ? { ...job, uid } : null;
  return { work, queue: useQueue(work), error, retry, loading: !!uid && job === undefined };
}
