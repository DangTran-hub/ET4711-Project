import { collection, doc, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../../../lib/firebase'

function watchRows(source, receive, fail) {
  return onSnapshot(source, snapshot => {
    receive(snapshot.docs.map(row => ({ ...row.data(), id: row.id })))
  }, fail)
}

export function watchTickets(_, receive, fail) {
  return watchRows(query(collection(db, 'tickets'), orderBy('createdAt', 'desc')), receive, fail)
}

export function watchTicket(id, receive, fail) {
  return onSnapshot(doc(db, 'tickets', id), snapshot => receive(snapshot.data() ?? null), fail)
}

export function watchEvents(id, receive, fail) {
  return watchRows(query(collection(db, 'tickets', id, 'events'), orderBy('at')), receive, fail)
}

export function watchTechnician(uid, receive, fail) {
  return onSnapshot(doc(db, 'users', uid), snapshot => receive(snapshot.data()?.displayName ?? null), fail)
}
