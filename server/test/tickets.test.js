const test = require('node:test')
const assert = require('node:assert/strict')
const { parseTicket, assertAssignable, documentId } = require('../src/features/tickets/ticketValidation')

const input = {
  deviceName: 'Rectifier', description: 'No power', location: { lat: 21, lng: 105 }, slaMinutes: 120,
}

test('ticket fields are allowlisted and SLA and coordinates are bounded', () => {
  for (const slaMinutes of [15, 1440]) {
    const ticket = parseTicket({ ...input, slaMinutes, status: 'APPROVED', location: { lat: -90, lng: 180 } })
    assert.equal(ticket.status, undefined)
    assert.equal(ticket.siteName, null)
  }
  for (const patch of [
    ...[14, 1441, 15.5, '120', undefined].map(slaMinutes => ({ slaMinutes })),
    ...[{ lat: 91, lng: 0 }, { lat: 0, lng: -181 }, { lat: '0', lng: 1 }, null].map(location => ({ location })),
    { deviceName: ' ' }, { description: null }, { siteName: 42 },
  ]) assert.throws(() => parseTicket({ ...input, ...patch }), { code: 'INVALID_BODY' })
  for (const id of ['', 'a/b/c', '..', undefined]) assert.throws(() => documentId(id), { status: 400 })
})

test('only unassigned OPEN tickets can transition to ASSIGNED', () => {
  assertAssignable({ status: 'OPEN', assignedTo: null })
  assert.throws(() => assertAssignable(undefined), { status: 404 })
  for (const status of ['ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW', 'APPROVED', 'REJECTED']) {
    assert.throws(() => assertAssignable({ status }), { status: 409, details: { currentStatus: status } })
  }
})

const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST
const local = host => /^(127\.0\.0\.1|localhost):\d+$/.test(host)
const enabled = local(authHost) && local(process.env.FIRESTORE_EMULATOR_HOST) &&
  process.env.GCLOUD_PROJECT === 'demo-et4711'

test('authenticated HTTP creation and competing assignments', { skip: !enabled }, async t => {
  const { initializeApp, deleteApp } = require('firebase-admin/app')
  const { getAuth } = require('firebase-admin/auth')
  const { getFirestore } = require('firebase-admin/firestore')
  const { createApp } = require('../src/app')
  const firebase = initializeApp({ projectId: 'demo-et4711' })
  const auth = getAuth(firebase)
  const db = getFirestore(firebase)
  const server = createApp({ auth, db }).listen(0, '127.0.0.1')
  const users = []
  let ref
  t.after(async () => {
    server.close()
    if (ref) await db.recursiveDelete(ref)
    for (const uid of users) {
      await db.collection('users').doc(uid).delete()
      await db.collection('technicianLocations').doc(uid).delete()
      await auth.deleteUser(uid)
    }
    await deleteApp(firebase)
  })

  async function account(role) {
    const { uid } = await auth.createUser({})
    users.push(uid)
    await auth.setCustomUserClaims(uid, { role })
    await db.collection('users').doc(uid).set({ isActive: true })
    const response = await fetch('http://' + authHost + '/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: await auth.createCustomToken(uid), returnSecureToken: true }),
    })
    assert.equal(response.status, 200)
    return { uid, token: (await response.json()).idToken }
  }

  const actor = await account('DISPATCHER')
  const a = await account('TECHNICIAN')
  const b = await account('TECHNICIAN')
  async function post(path, body, token = actor.token) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/tickets' + path, {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return { status: response.status, data: await response.json() }
  }

  assert.equal((await post('', input, 'invalid')).status, 401)
  assert.equal((await post('', input, a.token)).status, 403)
  assert.equal((await post('', {})).status, 400)
  const created = await post('', input)
  assert.equal(created.status, 201)
  ref = db.collection('tickets').doc(created.data.ticketId)
  const before = (await ref.get()).data()
  assert.equal(before.slaDeadline.toMillis() - before.createdAt.toMillis(), 120 * 60000)
  assert.equal(before.slaDeadline.toDate().toISOString(), created.data.slaDeadline)
  const assign = user => post('/' + ref.id + '/assign', { technicianUid: user.uid })
  assert.equal((await assign(actor)).data.error.code, 'TECHNICIAN_INACTIVE')
  assert.equal((await assign(a)).data.error.code, 'TECHNICIAN_NOT_ON_DUTY')
  for (const user of [a, b]) {
    await db.collection('technicianLocations').doc(user.uid).set({ isOnDuty: true })
  }
  for (const user of [actor, a]) {
    const profile = db.collection('users').doc(user.uid)
    await profile.update({ isActive: false })
    assert.equal((await assign(a)).status, user === actor ? 403 : 422)
    await profile.update({ isActive: true })
  }
  const results = await Promise.all([assign(a), assign(b)])
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409])
  assert.equal(results.find(r => r.status === 409).data.error.details.currentStatus, 'ASSIGNED')
  const after = (await ref.get()).data()
  assert.equal(after.assignedTo, results[0].status === 200 ? a.uid : b.uid)
  assert.deepEqual(after.slaDeadline, before.slaDeadline)
  const events = await ref.collection('events').get()
  assert.deepEqual(events.docs.map(doc => doc.data().type).sort(), ['ASSIGNED', 'CREATED'])
})
