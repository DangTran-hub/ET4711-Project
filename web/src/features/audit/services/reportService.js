import { doc, getDoc } from 'firebase/firestore'
import { getBlob, getStorage, ref } from 'firebase/storage'
import { db } from '../../../lib/firebase'

export async function loadReport(ticketId, reportId) {
  const report = (await getDoc(doc(db, 'reports', reportId))).data()
  if (!report) return null
  if (report.ticketId !== ticketId) throw new Error('Report mismatch')
  return report
}

export function loadPhoto(path) {
  return getBlob(ref(getStorage(db.app), path))
}
