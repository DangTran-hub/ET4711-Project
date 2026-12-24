const { FieldValue, Timestamp } = require('firebase-admin/firestore')
const { ApiError } = require('../../apiError')
const { checkActor } = require('../tickets/ticketService')

async function registerDevice(db, uid, token) {
  if (typeof token !== 'string' || !token || /\s/.test(token) || Buffer.byteLength(token) > 1500) {
    throw new ApiError(400, 'INVALID_BODY', 'Invalid FCM token.')
  }
  const devices = db.collection('deviceTokens')
  await db.runTransaction(async tx => {
    await checkActor(tx, db, uid)
    // A shared phone can change accounts without rotating its FCM token.
    const owners = await tx.get(devices.where('tokens', 'array-contains', token))
    const updatedAt = Timestamp.now()
    for (const owner of owners.docs) {
      if (owner.id !== uid) tx.update(owner.ref, { tokens: FieldValue.arrayRemove(token), updatedAt })
    }
    tx.set(devices.doc(uid), { tokens: FieldValue.arrayUnion(token), updatedAt }, { merge: true })
  })
}

module.exports = { registerDevice }
