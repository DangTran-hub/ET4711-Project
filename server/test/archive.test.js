const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { createApp } = require('../src/app')
const { assertAssignable, assertArchivable } = require('../src/features/tickets/ticketValidation')

const open = { status: 'OPEN', assignedTo: null, assignedAt: null }

test('archiving requires an explicitly unassigned OPEN ticket', () => {
  assertArchivable(open)
  assert.throws(() => assertArchivable(undefined), { status: 404 })
  for (const status of ['ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW', 'REJECTED', 'APPROVED', 'ARCHIVED']) {
    assert.throws(() => assertArchivable({ ...open, status }), { status: 409 })
  }
  for (const patch of [{ assignedTo: 'tech' }, { assignedAt: 123 }, { assignedTo: undefined }]) {
    assert.throws(() => assertArchivable({ ...open, ...patch }), { status: 409 })
  }
  assert.throws(() => assertAssignable({ ...open, status: 'ARCHIVED' }), { status: 409 })
})

test('archive endpoint enforces access and confirmation, preserves history and records one event', async t => {
  const records = new Map([
    ['users/actor', { isActive: true }],
    ['tickets/T1', { ...open, deviceName: 'Pump' }],
    ['tickets/T1/events/old', { type: 'CREATED' }],
  ])
  function collection(path) {
    return { doc(id = 'new') {
      const key = path + '/' + id
      return { key, collection: name => collection(key + '/' + name) }
    } }
  }
  const db = {
    collection,
    runTransaction: work => work({
      get: ref => ({ data: () => records.get(ref.key) }),
      update: (ref, data) => records.set(ref.key, { ...records.get(ref.key), ...data }),
      create: (ref, data) => {
        assert.equal(records.has(ref.key), false)
        records.set(ref.key, data)
      },
    }),
  }
  const auth = { verifyIdToken: async role => ({ uid: 'actor', role }) }
  const server = createApp({ db, auth }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  async function archive(role = 'DISPATCHER', confirmTicketId = 'T1') {
    const headers = { 'Content-Type': 'application/json' }
    if (role) headers.Authorization = 'Bearer ' + role
    const url = 'http://127.0.0.1:' + server.address().port + '/api/v1/tickets/T1/archive'
    const response = await fetch(url, {
      method: 'POST', headers, body: JSON.stringify({ confirmTicketId, actorUid: 'forged' }),
    })
    return response.status
  }
  assert.equal(await archive(null), 401)
  assert.equal(await archive('TECHNICIAN'), 403)
  assert.equal(await archive('DISPATCHER', 'T2'), 400)
  records.get('users/actor').isActive = false
  assert.equal(await archive(), 403)
  records.get('users/actor').isActive = true
  records.get('tickets/T1').status = 'ASSIGNED'
  assert.equal(await archive(), 409)
  records.get('tickets/T1').status = 'OPEN'
  assert.equal(records.size, 3)
  assert.equal(await archive(), 200)
  assert.equal(await archive(), 409)
  const ticket = records.get('tickets/T1')
  assert.equal(ticket.status, 'ARCHIVED')
  assert.equal(ticket.deviceName, 'Pump')
  assert.equal(records.get('tickets/T1/events/old').type, 'CREATED')
  const event = records.get('tickets/T1/events/new')
  assert.equal(event.actorUid, 'actor')
  assert.equal(event.type, 'ARCHIVED')
  assert.equal(event.at, ticket.updatedAt)
})
