import { collection, doc, getDocFromServer, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { db } from '../../../lib/firebase'

function watchRows(source, receive, fail) {
  return onSnapshot(source, snapshot => {
    receive(snapshot.docs.map(row => ({ ...row.data(), id: row.id })))
  }, fail)
}

export function watchTickets(_, receive, fail) {
  return watchRows(query(collection(db, 'tickets'), orderBy('createdAt', 'desc')), receive, fail)
}

export function refreshTicket(id) {
  return getDocFromServer(doc(db, 'tickets', id))
}

export function watchDuty(_, receive, fail) {
  return watchRows(query(collection(db, 'technicianLocations'), where('isOnDuty', '==', true)), receive, fail)
}

export function watchLocations(_, receive, fail) {
  return watchRows(collection(db, 'technicianLocations'), receive, fail)
}

export function watchProfiles(_, receive, fail) {
  return watchRows(query(collection(db, 'users'), where('role', '==', 'TECHNICIAN')), receive, fail)
}

export function watchWorkload(_, receive, fail) {
  const active = where('status', 'in', ['ASSIGNED', 'IN_PROGRESS', 'REJECTED'])
  return watchRows(query(collection(db, 'tickets'), active), receive, fail)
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
