import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { CHAT_TEXT_MAX, CHAT_WINDOW } from '@/config/constants';
import { getFirebase } from '@/lib/firebase';

export type Message = { id: string; text: string; mine: boolean; pending: boolean; time: Date };

function inbox(uid: string) {
  return collection(getFirebase()!.db, 'users', uid, 'conversations');
}

function messages(uid: string, dispatcher: string) {
  return collection(inbox(uid), dispatcher, 'messages');
}

export function watchInbox(uid: string, update: (ids: string[]) => void, fail: () => void) {
  return onSnapshot(inbox(uid), snapshot => update(snapshot.docs.map(doc => doc.id)), fail);
}

export function watchMessages(uid: string, dispatcher: string, update: (rows: Message[]) => void, fail: () => void) {
  const recent = query(messages(uid, dispatcher), orderBy('createdAt', 'desc'), limit(CHAT_WINDOW));
  // The inverted list puts the first (newest) row at the bottom.
  return onSnapshot(recent, { includeMetadataChanges: true }, snapshot => {
    update(snapshot.docs.map(doc => {
      const data = doc.data({ serverTimestamps: 'estimate' });
      return {
        id: doc.id, text: data.text, mine: data.senderUid === uid,
        time: data.createdAt.toDate(), pending: doc.metadata.hasPendingWrites,
      };
    }));
  }, fail);
}

export async function reply(uid: string, dispatcher: string, draft: string) {
  const text = draft.trim();
  if (!text || text.length > CHAT_TEXT_MAX) throw new Error('Invalid message');
  await addDoc(messages(uid, dispatcher), {
    senderUid: uid, senderRole: 'TECHNICIAN', text, createdAt: serverTimestamp(), schemaVersion: 1,
  });
}
