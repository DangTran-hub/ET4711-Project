const { Timestamp } = require('firebase-admin/firestore')
const { ApiError } = require('../../apiError')
const { valid, uuid, checkPosition, parseReport, verifyFile, reportFlags } = require('./evidence')

async function authorize(reader, db, ref, uid) {
  const profile = await reader.get(db.collection('users').doc(uid))
  if (profile.data()?.isActive !== true) throw new ApiError(403, 'ACCOUNT_INACTIVE', 'Inactive technician.')
  const ticket = (await reader.get(ref)).data()
  if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Missing ticket.')
  if (ticket.assignedTo !== uid) throw new ApiError(403, 'NOT_ASSIGNED_TO_YOU', 'Wrong technician.')
  return ticket
}

function requireStatus(ticket, allowed) {
  if (!allowed.includes(ticket.status)) {
    throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Invalid transition.', { currentStatus: ticket.status })
  }
}

function checkIn(db, uid, ticketId, body) {
  const ref = db.collection('tickets').doc(ticketId)
  const event = ref.collection('events').doc(uuid(body.clientEventId))
  const at = Timestamp.now()
  return db.runTransaction(async tx => {
    const ticket = await authorize(tx, db, ref, uid)
    const old = (await tx.get(event)).data()
    if (old) {
      valid(old.type === 'CHECKED_IN' && old.actorUid === uid)
      return { ticketId, status: old.toStatus, checkinAt: old.clientCapturedAt.toDate().toISOString(),
        distanceM: old.data.distanceM }
    }
    requireStatus(ticket, ['ASSIGNED'])
    valid(typeof body.wasDelayedOffline === 'boolean')
    const { checkinAt, distanceM, flags } = checkPosition(ticket, body, at)
    const status = 'IN_PROGRESS'
    tx.update(ref, { status, checkinAt, checkinReceivedAt: at, checkinDistanceM: distanceM, updatedAt: at })
    tx.create(event, { type: 'CHECKED_IN', actorUid: uid, at, fromStatus: ticket.status, toStatus: status,
      clientEventId: event.id, clientCapturedAt: checkinAt, note: null, data: { distanceM, flags }, schemaVersion: 1 })
    return { ticketId, status, checkinAt: checkinAt.toDate().toISOString(), distanceM }
  })
}

async function submit({ db, bucket }, uid, body) {
  const at = Timestamp.now()
  const ref = db.collection('tickets').doc(body.ticketId)
  const reports = db.collection('reports')
  const target = reports.doc(uuid(body.clientReportId))
  const status = 'PENDING_REVIEW'
  const response = (created, { attempt, flags }) => ({
    created, result: { reportId: target.id, attempt, ticketStatus: status, flags },
  })

  async function inspect(tx) {
    const ticket = await authorize(tx, db, ref, uid)
    const previous = (await tx.get(target)).data()
    if (previous) valid(previous.ticketId === ref.id && previous.technicianUid === uid)
    else requireStatus(ticket, ['IN_PROGRESS', 'REJECTED'])
    return { ticket, previous }
  }

  // Keep Storage I/O outside the transaction. Recheck ownership and state under lock.
  const first = await db.runTransaction(inspect)
  if (first.previous) return response(false, first.previous)
  valid(typeof body.wasDelayedOffline === 'boolean')
  const report = { ...parseReport(body), technicianUid: uid, status, receivedAt: at,
    reviewedBy: null, reviewedAt: null, rejectReason: null, schemaVersion: 1 }
  for (const photo of report.photos) await verifyFile(bucket, photo, 'image/jpeg')
  if (report.onsiteSignature) await verifyFile(bucket, report.onsiteSignature, 'image/png')

  return db.runTransaction(async tx => {
    const { ticket, previous } = await inspect(tx)
    if (previous) return response(false, previous)
    let start = ticket.checkinAt
    if (ticket.status === 'REJECTED') {
      start = (await tx.get(reports.doc(ticket.currentReportId))).data().reviewedAt
    }
    const checks = await tx.get(ref.collection('events').where('type', '==', 'CHECKED_IN'))
    const initial = checks.docs[0]?.data().data?.flags || []
    // The documented schema embeds hashes inside an array of photo objects.
    const hashes = new Set(report.photos.map(photo => photo.sha256))
    const history = await tx.get(reports.select('photos'))
    const duplicate = history.docs.some(row => row.data().photos.some(p => hashes.has(p.sha256)))
    const flags = reportFlags(report, ticket, start, body.wasDelayedOffline, initial, duplicate)
    const attempt = ticket.reportAttemptCount + 1
    tx.create(target, { ...report, attempt, flags })
    tx.update(ref, { status, updatedAt: at, currentReportId: target.id, reportAttemptCount: attempt })
    tx.create(ref.collection('events').doc(), { type: 'SUBMITTED', actorUid: uid, at,
      fromStatus: ticket.status, toStatus: status, clientEventId: null,
      clientCapturedAt: report.completedAt, note: null, data: null, schemaVersion: 1 })
    return response(true, { attempt, flags })
  })
}

module.exports = { checkIn, submit }
