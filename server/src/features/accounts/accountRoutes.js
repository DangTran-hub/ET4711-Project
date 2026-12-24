const express = require('express')
const { requireDispatcher } = require('../../middleware/dispatcher')
const { ApiError } = require('../../apiError')
const { provisionUser } = require('./provisionUser')
const { checkInvitation } = require('./invitations')

function accountData(body, role) {
  const allowed = ['email', 'displayName', 'password']
  if (role === 'DISPATCHER') allowed.push('invitationCode')
  if (!body || allowed.some(key => typeof body[key] !== 'string') ||
      Object.keys(body).some(key => !allowed.includes(key))) {
    throw new ApiError(400, 'INVALID_BODY', 'Invalid account fields.')
  }
  const displayName = body.displayName.trim()
  const email = body.email.trim()
  const { password } = body
  if (!displayName || displayName.length > 100 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
      password.length < 8 || password.length > 128 || !password.trim()) {
    throw new ApiError(400, 'INVALID_BODY', 'Invalid account details.')
  }
  return { displayName, email, password, role }
}

async function create({ auth, db }, res, account, guard) {
  // Check before creating Auth credentials and again inside the profile transaction.
  await guard()
  try {
    const uid = await provisionUser(auth, db, account, guard)
    res.status(201).json({ uid })
  } catch (error) {
    if (error.code === 'auth/email-already-exists') {
      throw new ApiError(409, 'EMAIL_IN_USE', 'Email already in use.')
    }
    if (['auth/invalid-email', 'auth/invalid-password', 'auth/password-does-not-meet-requirements'].includes(error.code)) {
      throw new ApiError(400, 'INVALID_BODY', 'Invalid email or password.')
    }
    throw error
  }
}

function accountRoutes(firebase) {
  const router = express.Router()
  const json = express.json({ limit: '4kb' })
  router.post('/auth/register-dispatcher', json, async (req, res) => {
    const account = accountData(req.body, 'DISPATCHER')
    const code = req.body.invitationCode.trim()
    await create(firebase, res, account, tx => checkInvitation(firebase.db, code, tx))
  })
  router.post('/technicians', requireDispatcher(firebase.auth), json, async (req, res) => {
    const ref = firebase.db.collection('users').doc(req.actorUid)
    await create(firebase, res, accountData(req.body, 'TECHNICIAN'), async tx => {
      const actor = await (tx ? tx.get(ref) : ref.get())
      if (actor.data()?.isActive !== true) {
        throw new ApiError(403, 'ACCOUNT_INACTIVE', 'Inactive account.')
      }
    })
  })
  return router
}

module.exports = { accountRoutes }
