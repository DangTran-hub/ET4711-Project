const test = require('node:test')
const assert = require('node:assert/strict')
const { Timestamp } = require('firebase-admin/firestore')
const { cloudProject } = require('../src/config/firebase')
const { createApp } = require('../src/app')

test('runtime selects the cloud project and rejects emulator connections', () => {
  assert.equal(cloudProject({}), 'et4711-project')
  assert.equal(cloudProject({ GCLOUD_PROJECT: 'other-project' }), 'other-project')
  for (const env of [
    { GCLOUD_PROJECT: 'demo-et4711' },
    { FIRESTORE_EMULATOR_HOST: 'localhost:8080' },
    { FIREBASE_AUTH_EMULATOR_HOST: 'localhost:9099' },
  ]) assert.throws(() => cloudProject(env))
})

test('POST stores a schema v1 ticket and CREATED event in the same transaction', async t => {
  const writes = new Map()
  function collection(path) {
    return {
      doc(id = 'auto-id') {
        return { id, path: path + '/' + id, collection: name => collection(path + '/' + id + '/' + name) }
      },
    }
  }
  const db = {
    collection,
    async runTransaction(work) {
      await work({
        async get(ref) {
          assert.equal(ref.path, 'users/dispatcher')
          return { data: () => ({ isActive: true }) }
        },
        create(ref, data) { writes.set(ref.path, data) },
      })
    },
  }
  const auth = {
    async verifyIdToken(token, checkRevoked) {
      assert.equal(token, 'test-token')
      assert.equal(checkRevoked, true)
      return { uid: 'dispatcher', role: 'DISPATCHER' }
    },
  }
  const server = createApp({ db, auth }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await require('node:events').once(server, 'listening')
  const location = { lat: 21.03, lng: 105.79 }
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/tickets', {
    method: 'POST',
    headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceName: 'Rectifier', description: 'Power loss', location, slaMinutes: 120,
      assignedTo: 'untrusted', status: 'ASSIGNED', createdBy: 'untrusted',
    }),
  })
  assert.equal(response.status, 201)
  const result = await response.json()
  const path = 'tickets/' + result.ticketId
  const ticket = writes.get(path)
  assert.equal(writes.size, 2)
  assert.ok(ticket.createdAt instanceof Timestamp)
  assert.ok(ticket.slaDeadline instanceof Timestamp)
  assert.equal(result.slaDeadline, ticket.slaDeadline.toDate().toISOString())
  assert.equal(ticket.slaDeadline.toMillis() - ticket.createdAt.toMillis(), 120 * 60000)
  assert.deepEqual(ticket, {
    deviceName: 'Rectifier', description: 'Power loss', siteName: null, location,
    status: 'OPEN', assignedTo: null, assignedAt: null, createdBy: 'dispatcher',
    createdAt: ticket.createdAt, updatedAt: ticket.createdAt, slaMinutes: 120,
    slaDeadline: ticket.slaDeadline, checkinAt: null, checkinReceivedAt: null,
    checkinDistanceM: null, currentReportId: null, reportAttemptCount: 0,
    escalatedAt: null, schemaVersion: 1,
  })
  const event = writes.get(path + '/events/auto-id')
  assert.equal(event.type, 'CREATED')
  assert.equal(event.toStatus, 'OPEN')
  assert.equal(event.actorUid, ticket.createdBy)
  assert.deepEqual(event.at, ticket.createdAt)
})
