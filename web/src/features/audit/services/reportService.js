import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore'
import { getImage, post } from '../../../lib/apiClient'
import { db } from '../../../lib/firebase'

export async function loadReport(ticketId, reportId) {
  const report = (await getDoc(doc(db, 'reports', reportId))).data()
  if (!report) return null
  if (report.ticketId !== ticketId) throw new Error('Report mismatch')
  return report
}

export function loadPhoto(reportId, fileId, signal) {
  return getImage('/reports/' + encodeURIComponent(reportId) + '/evidence/' + encodeURIComponent(fileId), signal)
}

export function watchAttempts(ticketId, receive, fail) {
  return onSnapshot(query(collection(db, 'reports'), where('ticketId', '==', ticketId)), snapshot => {
    receive(snapshot.docs.map(row => ({ id: row.id, attempt: row.data().attempt }))
      .sort((a, b) => b.attempt - a.attempt))
  }, fail)
}

export function decideReport(id, reason) {
  const path = '/reports/' + encodeURIComponent(id)
  return reason == null ? post(path + '/approve', {}) : post(path + '/reject', { reason })
}
