const { sendNotification } = require('../devices/sendNotification')
const { Timestamp } = require('firebase-admin/firestore')
const { ApiError } = require('../../apiError')
const { checkActor } = require('../tickets/ticketService')
const { uuid, verifyFile } = require('./evidence')

async function readEvidence({ db, bucket }, uid, reportId, fileId) {
  const ref = db.collection('reports').doc(uuid(reportId))
  const report = await db.runTransaction(async tx => {
    await checkActor(tx, db, uid)
    return (await tx.get(ref)).data()
  })
  const signature = fileId === 'signature'
  const file = signature ? report?.onsiteSignature : report?.photos.find(p => p.photoId === fileId)
  if (!file) throw new ApiError(404, 'NOT_FOUND', 'Evidence not found.')
  const name = signature ? 'signature.png' : file.phase.toLowerCase() + '_' + uuid(fileId) + '.jpg'
  if (file.storagePath !== 'reports/' + report.ticketId + '/' + reportId + '/' + name) {
    throw new ApiError(404, 'NOT_FOUND', 'Evidence path mismatch.')
  }
  const mime = signature ? 'image/png' : 'image/jpeg'
  return { mime, bytes: await verifyFile(bucket, file, mime) }
}

function assertReviewable(ticket, report, id) {
  if (ticket?.status !== 'PENDING_REVIEW' || report.status !== 'PENDING_REVIEW' ||
      ticket.currentReportId !== id || ticket.assignedTo !== report.technicianUid ||
      ticket.reportAttemptCount !== report.attempt) {
    throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Report is no longer current.',
      { currentStatus: ticket?.status })
  }
}

async function review(firebase, uid, id, status, reason) {
  const { db } = firebase
  const ref = db.collection('reports').doc(uuid(id))
  const note = status === 'REJECTED' && typeof reason === 'string' ? reason.trim() : null
  if (status === 'REJECTED' && !note) throw new ApiError(400, 'INVALID_BODY', 'Reason required.')
  const { report, event } = await db.runTransaction(async tx => {
    await checkActor(tx, db, uid)
    const report = (await tx.get(ref)).data()
    if (!report) throw new ApiError(404, 'NOT_FOUND', 'Missing report.')
    const ticket = db.collection('tickets').doc(report.ticketId)
    assertReviewable((await tx.get(ticket)).data(), report, id)
    const at = Timestamp.now()
    const event = ticket.collection('events').doc()
    tx.update(ref, { status, reviewedAt: at, reviewedBy: uid, rejectReason: note })
    tx.update(ticket, { status, updatedAt: at })
    tx.create(event, { type: status, actorUid: uid, at, fromStatus: report.status, toStatus: status,
      clientEventId: null, clientCapturedAt: null, data: null, note, schemaVersion: 1 })
    return { report, event }
  })

  const result = { reportStatus: status, ticketStatus: status }
  // Firestore may retry a transaction. Only notify after the final commit.
  if (status === 'REJECTED') {
    result.notificationSent = await sendNotification(firebase, report.technicianUid,
      { type: 'TICKET_REJECTED', ticketId: report.ticketId },
      { title: 'Yêu cầu làm lại', body: 'Mở phiếu để xem lý do và cập nhật báo cáo.' })
      .catch(() => false)
    if (!result.notificationSent) {
      await event.update({ note: note + ' · FCM failed' }).catch(() => console.warn('FCM event update failed'))
    }
  }
  return result
}

module.exports = { review, assertReviewable, readEvidence }
