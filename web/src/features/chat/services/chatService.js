import { doc, writeBatch, collection, limit, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../../../lib/firebase'

const CHAT_WINDOW = 50
const conversation = uid => doc(db, 'users', uid, 'conversations', auth.currentUser.uid)
const messages = uid => collection(conversation(uid), 'messages')

export function watchLatest(id, receive, fail) {
  const latest = query(messages(id), orderBy('createdAt', 'desc'), limit(1))
  return onSnapshot(latest, snapshot => receive(snapshot.docs[0]?.data({ serverTimestamps: 'estimate' })), fail)
}

export function watchMessages(id, receive, fail) {
  return watchHistory(messages(id), receive, fail)
}

export function watchArchive(id, receive, fail) {
  return watchHistory(collection(db, 'tickets', id, 'messages'), receive, fail)
}

function watchHistory(source, receive, fail) {
  const recent = query(source, orderBy('createdAt', 'desc'), limit(CHAT_WINDOW))
  return onSnapshot(recent, { includeMetadataChanges: true }, snapshot => {
    receive(snapshot.docs.reverse().map(row => ({
      ...row.data({ serverTimestamps: 'estimate' }), id: row.id, pending: row.metadata.hasPendingWrites,
    })))
  }, fail)
}

export function sendMessage(id, text) {
  const batch = writeBatch(db)
  batch.set(conversation(id), { schemaVersion: 1 })
  batch.set(doc(messages(id)), {
    senderUid: auth.currentUser.uid, senderRole: 'DISPATCHER', text,
    createdAt: serverTimestamp(), schemaVersion: 1,
  })
  return batch.commit()
}
