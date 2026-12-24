const { sendNotification } = require('../devices/sendNotification')
const { Timestamp } = require('firebase-admin/firestore')
const { ApiError } = require('../../apiError')
const { assertAssignable, assertArchivable } = require('./ticketValidation')

async function checkActor(tx, db, uid) {
  const profile = await tx.get(db.collection('users').doc(uid))
  if (profile.data()?.isActive !== true) {
    throw new ApiError(403, 'ACCOUNT_INACTIVE', 'Inactive account.')
  }
}

function appendEvent(tx, ref, actorUid, at, type, fromStatus, toStatus, note = null) {
  const event = ref.collection('events').doc()
  tx.create(event, {
    type, fromStatus, toStatus, actorUid, at, note,
    clientEventId: null, clientCapturedAt: null, data: null, schemaVersion: 1,
  })
  return event
}

async function createTicket(db, actorUid, input) {
  const ref = db.collection('tickets').doc()
  // Keep the original creation time and deadline across transaction retries.
  const createdAt = Timestamp.now()
  const slaDeadline = Timestamp.fromMillis(createdAt.toMillis() + input.slaMinutes * 60000)

  await db.runTransaction(async tx => {
    await checkActor(tx, db, actorUid)
    tx.create(ref, {
      ...input, status: 'OPEN', createdBy: actorUid, createdAt, updatedAt: createdAt, slaDeadline,
      assignedTo: null, assignedAt: null, checkinAt: null, checkinReceivedAt: null,
      checkinDistanceM: null, currentReportId: null, reportAttemptCount: 0,
      escalatedAt: null, schemaVersion: 1,
    })
    appendEvent(tx, ref, actorUid, createdAt, 'CREATED', null, 'OPEN')
  })
  return { ticketId: ref.id, status: 'OPEN', slaDeadline: slaDeadline.toDate().toISOString() }
}

async function checkTechnician(auth, uid) {
  const inactive = new ApiError(422, 'TECHNICIAN_INACTIVE', 'Technician unavailable.')
  let user
  try {
    user = await auth.getUser(uid)
  } catch (error) {
    if (error.code === 'auth/user-not-found') throw inactive
    throw error
  }
  if (user.disabled || user.customClaims?.role !== 'TECHNICIAN') throw inactive
}

async function assignTicket(firebase, actorUid, ticketId, technicianUid) {
  const { db, auth } = firebase
  const ref = db.collection('tickets').doc(ticketId)
  const { event, deviceName } = await db.runTransaction(async tx => {
    await checkActor(tx, db, actorUid)
    const ticket = (await tx.get(ref)).data()
    assertAssignable(ticket)
    const [profile, location] = await tx.getAll(
      db.collection('users').doc(technicianUid),
      db.collection('technicianLocations').doc(technicianUid),
    )
    if (profile.data()?.isActive !== true) {
      throw new ApiError(422, 'TECHNICIAN_INACTIVE', 'Inactive technician.')
    }
    // Auth is external to Firestore. Re-read the claim on each transaction attempt.
    await checkTechnician(auth, technicianUid)
    if (location.data()?.isOnDuty !== true) {
      throw new ApiError(422, 'TECHNICIAN_NOT_ON_DUTY', 'Technician is off duty.')
    }
    const assignedAt = Timestamp.now()
    tx.update(ref, { status: 'ASSIGNED', assignedTo: technicianUid, assignedAt, updatedAt: assignedAt })
    const event = appendEvent(tx, ref, actorUid, assignedAt, 'ASSIGNED', 'OPEN', 'ASSIGNED')
    return { event, deviceName: ticket.deviceName }
  })

  // A retried transaction must never send duplicate notifications.
  const notificationSent = await sendNotification(firebase, technicianUid,
    { type: 'TICKET_ASSIGNED', ticketId },
    { title: 'Bạn có công việc mới', body: (deviceName || 'Mở phiếu để xem chi tiết.').slice(0, 120) })
    .catch(() => false)
  if (!notificationSent) {
    await event.update({ note: 'FCM failed' }).catch(() => console.warn('FCM event update failed'))
  }
  return { ticketId, status: 'ASSIGNED', assignedTo: technicianUid, notificationSent }
}

async function archiveTicket(db, actorUid, ticketId) {
  const ref = db.collection('tickets').doc(ticketId)
  await db.runTransaction(async tx => {
    await checkActor(tx, db, actorUid)
    assertArchivable((await tx.get(ref)).data())
    const at = Timestamp.now()
    tx.update(ref, { status: 'ARCHIVED', updatedAt: at })
    appendEvent(tx, ref, actorUid, at, 'ARCHIVED', 'OPEN', 'ARCHIVED')
  })
  return { ticketId, status: 'ARCHIVED' }
}

module.exports = { createTicket, assignTicket, archiveTicket, checkActor }
