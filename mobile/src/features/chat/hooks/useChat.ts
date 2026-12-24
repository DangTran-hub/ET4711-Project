import { useCallback, useEffect, useRef, useState } from 'react';
import { reply, watchInbox, watchMessages, type Message } from '../services/chatService';

function useSubscription<T>(watch: (update: (data: T[]) => void, fail: () => void) => () => void) {
  const [rows, setRows] = useState<T[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => watch(setRows, () => setFailed(true)), [watch, attempt]);
  function retry() {
    setFailed(false);
    setAttempt(value => value + 1);
  }
  return { rows, failed, retry };
}

export function useInbox(uid: string) {
  const watch = useCallback((update: (ids: string[]) => void, fail: () => void) =>
    watchInbox(uid, update, fail), [uid]);
  return useSubscription(watch);
}

export function useChat(uid: string, dispatcher: string, online: boolean) {
  const watch = useCallback((update: (rows: Message[]) => void, fail: () => void) =>
    watchMessages(uid, dispatcher, update, fail), [uid, dispatcher]);
  const subscription = useSubscription(watch);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [unsent, setUnsent] = useState('');
  const busy = useRef(false);
  const ready = online && !sending && !subscription.failed && !!subscription.rows;
  const canSend = ready && !unsent && !!draft.trim();

  async function send() {
    const text = unsent || draft;
    if (!ready || !text.trim() || busy.current) return;
    busy.current = true;
    setSending(true);
    if (!unsent) setDraft('');
    setUnsent('');
    try {
      await reply(uid, dispatcher, text);
    } catch {
      setUnsent(text);
    } finally {
      setSending(false);
      busy.current = false;
    }
  }
  return { ...subscription, draft, setDraft, send, sending, canSend, ready, unsent, discard: () => setUnsent('') };
}
