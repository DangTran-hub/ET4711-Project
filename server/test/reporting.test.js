const test = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID, createHash } = require('node:crypto')
const { Timestamp, getFirestore } = require('firebase-admin/firestore')
const { checkPosition, parseReport, verifyFile, verifyPhotos, reportFlags } = require('../src/features/reporting/evidence')
const { createApp } = require('../src/app')
const { assertReviewable } = require('../src/features/reporting/reviewService')
const { once } = require('node:events')

const location = { lat: 21, lng: 105 }
const now = Timestamp.now()
const capturedAt = now.toDate().toISOString()
const fix = { capturedAt, location, accuracy: 50, mockLocationDetected: false }
const check = { ...fix, clientEventId: randomUUID(), wasDelayedOffline: false }
const bytes = Buffer.from('ffd8ffe000104a464946000101ffd9', 'hex')
test('photo checks overlap in pairs, verify the final photo and stop on failure', async () => {
  let active = 0, peak = 0, checked = 0
  const bucket = { file: () => ({
    getMetadata: async () => [{ contentType: 'image/jpeg', size: bytes.length }],
    download: async () => {
      peak = Math.max(peak, ++active)
      await new Promise(resolve => setImmediate(resolve))
      active--
      checked++
      return [bytes]
    },
  }) }
  const photo = { sizeBytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
  await verifyPhotos(bucket, Array(5).fill(photo))
  assert.equal(peak, 2)
  assert.equal(checked, 5)
  await assert.rejects(verifyPhotos(bucket, [photo, { ...photo, sha256: '' }, photo]), { code: 'PHOTO_HASH_MISMATCH' })
  assert.equal(checked, 7)
})

function report(ticketId) {
  const clientReportId = randomUUID()
  const photos = ['BEFORE', 'AFTER'].map(phase => {
    const photoId = randomUUID()
    return { ...fix, photoId, phase, heading: null, source: 'IN_APP_CAMERA', deviceId: randomUUID(),
      sha256: createHash('sha256').update(bytes).digest('hex'), sizeBytes: bytes.length,
      storagePath: `reports/${ticketId}/${clientReportId}/${phase.toLowerCase()}_${photoId}.jpg` }
  })
  return { ticketId, clientReportId, photos, completedAt: capturedAt, wasDelayedOffline: false }
}

test('server computes distance and checks accuracy independently of client values', () => {
  assert.equal(checkPosition({ location }, check, now).distanceM, 0)
  assert.throws(() => checkPosition({ location }, { ...check, accuracy: 51 }, now), { code: 'GPS_ACCURACY_TOO_LOW' })
  assert.throws(() => checkPosition({ location }, {
    ...check, distanceM: 0, location: { lat: 21.001, lng: 105 },
  }, now), { code: 'OUT_OF_GEOFENCE' })
  assert.throws(() => checkPosition({ location }, { ...check, accuracy: -1 }, now), { code: 'INVALID_BODY' })
})

test('report evidence is bound to ticket, draft, phase and camera', async () => {
  const body = report('T1')
  assert.throws(() => parseReport({ ...body, photos: body.photos.slice(1) }), { code: 'REPORT_INCOMPLETE' })
  assert.throws(() => parseReport({ ...body, ticketId: 'T2' }), { code: 'INVALID_BODY' })
  const photo = body.photos[0]
  const bucket = { file: () => ({
    getMetadata: () => [{ contentType: 'image/jpeg', size: bytes.length }], download: () => [bytes],
  }) }
  await assert.rejects(verifyFile(bucket, { ...photo, sha256: '0'.repeat(64) }, 'image/jpeg'),
    { code: 'PHOTO_HASH_MISMATCH' })
  photo.source = 'GALLERY'
  assert.throws(() => parseReport(body), { code: 'INVALID_BODY' })
})

test('offline delays alone do not flag skew, but duplicate and suspicious evidence is flagged', () => {
  const data = parseReport(report('T1'))
  data.receivedAt = Timestamp.fromMillis(now.toMillis() + 3600000)
  assert.deepEqual(reportFlags(data, { location }, now, true, [], false), [])
  data.photos[0].accuracy = 51
  data.photos[0].mockLocationDetected = true
  assert.deepEqual(reportFlags(data, { location }, now, false, [], true).map(f => f.code).sort(),
    ['CLOCK_SKEW', 'DUPLICATE_HASH', 'LOW_GPS_ACCURACY', 'MOCK_LOCATION'])
})

test('only the current pending report by the assigned technician can be reviewed', () => {
  const status = 'PENDING_REVIEW'
  const ticket = { status, assignedTo: 'tech', currentReportId: 'new', reportAttemptCount: 2 }
  const report = { status, technicianUid: 'tech', attempt: 2 }
  assertReviewable(ticket, report, 'new')
  for (const change of [{ status: 'APPROVED' }, { currentReportId: 'old' },
    { assignedTo: 'other' }, { reportAttemptCount: 3 }]) {
    assert.throws(() => assertReviewable({ ...ticket, ...change }, report, 'new'), { status: 409 })
  }
  assert.throws(() => assertReviewable(ticket, { ...report, status: 'REJECTED' }, 'new'), { status: 409 })
})

const local = process.env.GCLOUD_PROJECT === 'demo-et4711' &&
  [process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_STORAGE_EMULATOR_HOST]
    .every(host => /^127\.0\.0\.1:\d+$/.test(host))

test('HTTP check-in, upload, submission, replay and rejected rework', { skip: !local }, async t => {
  const { initializeApp, deleteApp } = require('firebase-admin/app')
  const { getStorage } = require('firebase-admin/storage')
  const app = initializeApp({ projectId: 'demo-et4711', storageBucket: 'demo-et4711.firebasestorage.app' })
  const db = getFirestore(app)
  const bucket = getStorage(app).bucket()
  const tech = db.collection('users').doc()
  const ticket = db.collection('tickets').doc()
  const auth = { verifyIdToken: async role => ({ role, uid: tech.id }) }
  const notifications = []
  const messaging = {
    async sendEachForMulticast(message) {
      notifications.push(message)
      return { successCount: 0, responses: [{ error: { code: 'messaging/registration-token-not-registered' } }] }
    },
  }
  const devices = db.collection('deviceTokens').doc(tech.id)
  const server = createApp({ db, auth, bucket, messaging }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    server.close()
    await bucket.deleteFiles({ prefix: 'reports/' + ticket.id + '/' })
    for (const doc of (await db.collection('reports').where('ticketId', '==', ticket.id).get()).docs) await doc.ref.delete()
    await db.recursiveDelete(ticket)
    await tech.delete()
    await devices.delete()
    await deleteApp(app)
  })
  async function post(path, data, role = 'TECHNICIAN') {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/' + path, {
      method: 'POST', headers: { authorization: 'Bearer ' + role, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return { status: res.status, body: await res.json() }
  }
  const path = 'tickets/' + ticket.id + '/check-in'
  const body = report(ticket.id)
  await ticket.set({ status: 'ASSIGNED', assignedTo: 'other', location, reportAttemptCount: 0 })
  assert.equal((await post(path, check, 'DISPATCHER')).status, 403)
  assert.equal((await post(path, check)).body.error.code, 'ACCOUNT_INACTIVE')
  await tech.set({ isActive: true })
  assert.equal((await post(path, check)).body.error.code, 'NOT_ASSIGNED_TO_YOU')
  await ticket.update({ assignedTo: tech.id })
  assert.equal((await post('reports', body)).status, 409)
  assert.equal((await post(path, { ...check, accuracy: 75 })).status, 422)
  assert.equal((await ticket.get()).data().status, 'ASSIGNED')
  const accepted = await post(path, check)
  assert.equal(accepted.body.status, 'IN_PROGRESS')
  assert.deepEqual(await post(path, check), accepted)
  assert.equal((await post(path, { ...check, clientEventId: randomUUID() })).status, 409)
  assert.equal((await post('reports', body)).body.error.code, 'PHOTO_NOT_FOUND')
  async function upload(data) {
    for (const p of data.photos) await bucket.file(p.storagePath).save(bytes, { contentType: 'image/jpeg' })
  }
  await upload(body)
  const invalid = structuredClone(body)
  invalid.photos[1].sha256 = '0'.repeat(64)
  assert.equal((await post('reports', invalid)).body.error.code, 'PHOTO_HASH_MISMATCH')
  assert.equal((await ticket.get()).data().status, 'IN_PROGRESS')
  const first = await post('reports', body)
  assert.equal(first.status, 201)
  assert.equal(first.body.ticketStatus, 'PENDING_REVIEW')
  const evidence = 'http://127.0.0.1:' + server.address().port + '/api/v1/reports/' + body.clientReportId + '/evidence/'
  const read = (id, role) => fetch(evidence + id, { headers: { authorization: 'Bearer ' + role } })
  assert.equal((await read(body.photos[0].photoId, 'TECHNICIAN')).status, 403)
  assert.equal((await read(randomUUID(), 'DISPATCHER')).status, 404)
  for (const photo of body.photos) {
    const response = await read(photo.photoId, 'DISPATCHER')
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'image/jpeg')
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes)
  }
  assert.deepEqual(await post('reports', body), { status: 200, body: first.body })
  assert.equal((await ticket.get()).data().reportAttemptCount, 1)
  assert.equal((await ticket.collection('events').get()).size, 2)
  const reject = 'reports/' + body.clientReportId + '/reject'
  assert.equal((await post(reject, { reason: 'blur' })).status, 403)
  assert.equal((await post(reject, { reason: '  ' }, 'DISPATCHER')).status, 400)
  await devices.set({ tokens: ['expired'], updatedAt: Timestamp.now() })
  const decision = await post(reject, { reason: ' blur ' }, 'DISPATCHER')
  assert.equal(decision.body.notificationSent, false)
  assert.deepEqual(notifications[0].data, { type: 'TICKET_REJECTED', ticketId: ticket.id })
  assert.deepEqual((await devices.get()).data().tokens, [])
  const rejected = await ticket.collection('events').where('type', '==', 'REJECTED').get()
  assert.match(rejected.docs[0].data().note, /FCM failed/)
  assert.equal((await db.collection('reports').doc(body.clientReportId).get()).data().rejectReason, 'blur')
  const second = report(ticket.id)
  await upload(second)
  const redo = await post('reports', second)
  assert.equal(redo.body.attempt, 2)
  assert.ok(redo.body.flags.some(flag => flag.code === 'DUPLICATE_HASH'))
  assert.equal((await ticket.get()).data().currentReportId, second.clientReportId)
  assert.equal((await post(reject, { reason: 'old' }, 'DISPATCHER')).status, 409)
  const approve = 'reports/' + second.clientReportId + '/approve'
  const results = await Promise.all([post(approve, {}, 'DISPATCHER'), post(approve, {}, 'DISPATCHER')])
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409])
  assert.deepEqual(results.find(r => r.status === 200).body, {
    ticketStatus: 'APPROVED', reportStatus: 'APPROVED',
  })
  assert.equal((await ticket.get()).data().status, 'APPROVED')
  const approved = (await db.collection('reports').doc(second.clientReportId).get()).data()
  assert.equal(approved.status, 'APPROVED')
  assert.ok(approved.reviewedAt instanceof Timestamp)
  assert.equal((await ticket.collection('events').where('type', '==', 'APPROVED').get()).size, 1)
  assert.equal((await post('reports/' + second.clientReportId + '/reject', { reason: 'late' }, 'DISPATCHER')).status, 409)
  assert.equal((await ticket.collection('events').get()).size, 5)
  assert.equal(notifications.length, 1)
})
