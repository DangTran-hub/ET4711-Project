const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { createApp } = require('../src/app')
const { sendNotification } = require('../src/features/devices/sendNotification')

test('an empty device list never calls FCM', async () => {
  const ref = { get: async () => ({ data: () => undefined }) }
  const db = { collection: () => ({ doc: () => ref }) }
  let calls = 0
  const messaging = { sendEachForMulticast() { calls++ } }
  assert.equal(await sendNotification({ db, messaging }, 'tech', {}, {}), false)
  assert.equal(calls, 0)
})

const local = /^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST)
test('register devices and notify once after assignment commits', { skip: !local }, async t => {
  const { initializeApp, deleteApp } = require('firebase-admin/app')
  const { getFirestore } = require('firebase-admin/firestore')
  const app = initializeApp({ projectId: 'demo-et4711' })
  const db = getFirestore(app)
  const tech = db.collection('users').doc()
  const dispatcher = db.collection('users').doc()
  const location = db.collection('technicianLocations').doc(tech.id)
  const devices = db.collection('deviceTokens').doc(tech.id)
  const previous = db.collection('deviceTokens').doc(dispatcher.id)
  const ticket = db.collection('tickets').doc()
  const other = db.collection('tickets').doc()
  const auth = {
    verifyIdToken: async role => ({ role, uid: role === 'TECHNICIAN' ? tech.id : dispatcher.id }),
    getUser: async () => ({ customClaims: { role: 'TECHNICIAN' } }),
  }
  const sends = []
  const messaging = {
    async sendEachForMulticast(message) {
      const data = (await db.collection('tickets').doc(message.data.ticketId).get()).data()
      sends.push({ message, data })
      if (message.data.ticketId === other.id) throw Error('FCM unavailable')
      return { successCount: 1, responses: message.tokens.map(token => token === 'expired'
        ? { error: { code: 'messaging/registration-token-not-registered' } } : { success: true }) }
    },
  }
  const server = createApp({ db, auth, messaging }).listen(0, '127.0.0.1')
  t.after(async () => {
    server.close()
    for (const ref of [ticket, other, tech, dispatcher, location, devices, previous]) await db.recursiveDelete(ref)
    await deleteApp(app)
  })
  await once(server, 'listening')
  const request = (method, path, role, body) => fetch(
    'http://127.0.0.1:' + server.address().port + '/api/v1/' + path, {
      method, body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + role },
    })
  const register = (fcmToken, role = 'TECHNICIAN') =>
    request('PUT', 'devices/token', role, { fcmToken, uid: dispatcher.id })
  const assign = ref => request('POST', 'tickets/' + ref.id + '/assign', 'DISPATCHER',
    { technicianUid: tech.id })
  assert.equal((await register('bad token')).status, 400)
  assert.equal((await register('phone')).status, 403)
  for (const ref of [tech, dispatcher]) await ref.set({ isActive: true })
  await location.set({ isOnDuty: true })
  for (const ref of [ticket, other]) await ref.set({ status: 'OPEN', assignedTo: null, deviceName: 'Pump' })
  assert.equal((await register('phone', 'DISPATCHER')).status, 204)
  for (const token of ['phone', 'phone', 'expired']) assert.equal((await register(token)).status, 204)
  assert.deepEqual((await previous.get()).data().tokens, [])
  assert.deepEqual((await devices.get()).data().tokens, ['phone', 'expired'])
  const results = await Promise.all([assign(ticket), assign(ticket)])
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409])
  assert.equal((await results.find(r => r.ok).json()).notificationSent, true)
  assert.equal(sends.length, 1)
  assert.equal(sends[0].data.assignedTo, tech.id)
  assert.equal(sends[0].data.status, 'ASSIGNED')
  assert.deepEqual(sends[0].message.data, { type: 'TICKET_ASSIGNED', ticketId: ticket.id })
  assert.equal(sends[0].message.notification.body, 'Pump')
  assert.deepEqual((await devices.get()).data().tokens, ['phone'])
  assert.equal((await (await assign(other)).json()).notificationSent, false)
  assert.equal((await other.get()).data().status, 'ASSIGNED')
  assert.match((await other.collection('events').get()).docs[0].data().note, /FCM failed/)
})
