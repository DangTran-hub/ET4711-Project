const { createHash, randomBytes } = require('node:crypto')
const { FieldValue } = require('firebase-admin/firestore')
const { ApiError } = require('../../apiError')

const DISPATCHER_INVITE_HOURS = 24

function invitation(db, code) {
  const id = createHash('sha256').update(code).digest('hex')
  return db.collection('dispatcherInvitations').doc(id)
}

async function issueInvitation(db) {
  const code = randomBytes(24).toString('base64url')
  await invitation(db, code).create({ schemaVersion: 1, createdAt: FieldValue.serverTimestamp() })
  return code
}

async function checkInvitation(db, code, tx) {
  const ref = invitation(db, code)
  const snapshot = await (tx ? tx.get(ref) : ref.get())
  const created = snapshot.data()?.createdAt?.toMillis()
  if (!created || Date.now() >= created + DISPATCHER_INVITE_HOURS * 3600000) {
    throw new ApiError(403, 'INVALID_INVITATION', 'Invalid or expired invitation.')
  }
  if (tx) tx.delete(ref)
}

module.exports = { issueInvitation, checkInvitation }
