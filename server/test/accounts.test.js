const test = require('node:test')
const assert = require('node:assert/strict')
const { createApp } = require('../src/app')
const { issueInvitation } = require('../src/features/accounts/invitations')

const account = { displayName: ' Test ', email: 'test@example.test', password: 'test-pass' }
const register = '/auth/register-dispatcher'

async function fixture(t) {
  const docs = new Map([['users/active', { isActive: true }], ['users/inactive', { isActive: false }]])
  const deleted = []
  const claims = new Map()
  let attempts = 0
  const auth = {
    verifyIdToken: async uid => ({ uid, role: uid === 'tech' ? 'TECHNICIAN' : 'DISPATCHER' }),
    createUser: async () => ({ uid: 'new' + ++attempts }),
    setCustomUserClaims: async (uid, data) => claims.set(uid, data),
    deleteUser: async uid => deleted.push(uid),
  }
  const db = {
    collection: name => ({ doc(id) {
      const path = name + '/' + id
      return {
        path,
        create: () => docs.set(path, { createdAt: { toMillis: Date.now } }),
        get: () => ({ data: () => docs.get(path) }),
      }
    } }),
    runTransaction: fn => fn({
      get: ref => ref.get(),
      delete: ref => docs.delete(ref.path),
      create: (ref, data) => docs.set(ref.path, data),
    }),
  }
  const server = createApp({ db, auth }).listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  t.after(() => server.close())
  async function post(path, fields, actor) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1' + path, {
      method: 'POST', body: JSON.stringify({ ...account, ...fields }),
      headers: { 'Content-Type': 'application/json', ...(actor && { Authorization: 'Bearer ' + actor }) },
    })
    const result = await response.json()
    return result.error?.code ?? result.uid
  }
  return { post, auth, db, docs, claims, deleted }
}

test('only active dispatchers can create technicians and clients cannot assign roles', async t => {
  const { post, docs, claims } = await fixture(t)
  assert.equal(await post('/technicians'), 'UNAUTHENTICATED')
  assert.equal(await post('/technicians', {}, 'tech'), 'FORBIDDEN_ROLE')
  assert.equal(await post('/technicians', {}, 'inactive'), 'ACCOUNT_INACTIVE')
  assert.equal(await post('/technicians', { role: 'DISPATCHER' }, 'active'), 'INVALID_BODY')
  assert.equal(await post('/technicians', { password: 'short' }, 'active'), 'INVALID_BODY')
  assert.equal(await post('/technicians', {}, 'active'), 'new1')
  assert.deepEqual(claims.get('new1'), { role: 'TECHNICIAN' })
  assert.equal(docs.get('users/new1').password, undefined)
  assert.equal(docs.get('users/new1').isActive, true)
})

test('invitations expire and can only be used once', async t => {
  const { post, db, docs, claims } = await fixture(t)
  const expired = await issueInvitation(db)
  const key = [...docs.keys()].find(path => path.startsWith('dispatcherInvitations/'))
  docs.set(key, { createdAt: { toMillis: () => 1 } })
  assert.equal(await post(register, { invitationCode: expired }), 'INVALID_INVITATION')
  const invitationCode = await issueInvitation(db)
  assert.equal(await post(register, { invitationCode }), 'new1')
  assert.deepEqual(claims.get('new1'), { role: 'DISPATCHER' })
  assert.equal(await post(register, { invitationCode }), 'INVALID_INVITATION')
})

test('duplicate email preserves invitation, concurrent redemption rolls back Auth', async t => {
  const { post, db, auth, docs, deleted } = await fixture(t)
  const invitationCode = await issueInvitation(db)
  auth.createUser = async () => { throw Object.assign(Error(), { code: 'auth/email-already-exists' }) }
  assert.equal(await post(register, { invitationCode }), 'EMAIL_IN_USE')
  auth.createUser = async () => {
    docs.clear()
    return { uid: 'loser' }
  }
  assert.equal(await post(register, { invitationCode }), 'INVALID_INVITATION')
  assert.deepEqual(deleted, ['loser'])
  assert.equal(docs.size, 0)
})
