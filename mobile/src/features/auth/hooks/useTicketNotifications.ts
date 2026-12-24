import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { listenForTickets, type PushStatus } from '../services/notifications';

export function useTicketNotifications(uid: string, active: boolean, online: boolean,
  jobs: readonly { id: string }[] | undefined) {
  const [pending, setPending] = useState<string>();
  const [status, setStatus] = useState<PushStatus>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    void listenForTickets(uid, setPending, setStatus, controller.signal).catch(() => {
      if (!controller.signal.aborted) setStatus('FAILED');
    });
    return () => controller.abort();
  }, [uid, active, online, attempt]);

  useEffect(() => {
    // A tap can arrive before Firestore supplies this user's assignment.
    if (!active || !pending || !jobs?.some(job => job.id === pending)) return;
    const frame = requestAnimationFrame(() => {
      router.navigate({ pathname: '/work', params: { id: pending } });
      setPending(undefined);
    });
    return () => cancelAnimationFrame(frame);
  }, [pending, active, jobs]);

  return { status, retry: () => setAttempt(value => value + 1) };
}
