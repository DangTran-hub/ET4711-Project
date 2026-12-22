import { useSyncExternalStore } from 'react';
import { snapshot, state, subscribe, type Work } from '../services/queue';

export function useQueue(work: Work | null) {
  const version = useSyncExternalStore(subscribe, snapshot);
  return work && readQueue(work, version);
}

// Re-read SQLite after each committed mutation, even if the Firestore ticket hasn't changed.
function readQueue(work: Work, _version: number) {
  return state(work);
}
