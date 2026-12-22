import test from 'node:test'
import assert from 'node:assert/strict'
import { buildRoster, distanceMeters, filterRoster, matchesQueue, signalLost } from './dispatch.js'
import { LOCATION_STALE_AFTER_S } from './config.js'

test('dispatch excludes assigned and archived tickets, archive has a separate filter', () => {
  const ticket = { status: 'OPEN', assignedTo: null, assignedAt: null }
  assert.equal(matchesQueue(ticket, 'ALL', true), true)
  for (const patch of [{ assignedTo: 'tech' }, { assignedAt: 1 }, { status: 'ASSIGNED' }, { status: 'ARCHIVED' }]) {
    assert.equal(matchesQueue({ ...ticket, ...patch }, 'ALL', true), false)
  }
  const archived = { status: 'ARCHIVED' }
  assert.equal(matchesQueue(archived, 'ALL', false), false)
  assert.equal(matchesQueue(archived, 'ARCHIVED', false), true)
})

const site = { lat: 0, lng: 0 }

test('Haversine returns meters across the date line and handles missing GPS', () => {
  assert.equal(distanceMeters(site, site), 0)
  assert.equal(distanceMeters(site, null), null)
  assert.equal(Math.round(distanceMeters({ lat: 0, lng: 179.5 }, { lat: 0, lng: -179.5 })), 111195)
})

test('signal is lost strictly after the configured interval', () => {
  const timestamp = { toMillis: () => 0 }
  const threshold = LOCATION_STALE_AFTER_S * 1000
  assert.equal(signalLost(timestamp, threshold), false)
  assert.equal(signalLost(timestamp, threshold + 1), true)
})

test('only active on-duty profiles appear, sorted by distance with missing GPS last', () => {
  const profiles = ['An', 'Đức Huy', 'Nam', 'Minh'].map((displayName, id) =>
    ({ id, displayName, isActive: id !== 2 }))
  const duty = [{ id: 0, location: null }, { id: 1, location: { lat: 0, lng: .01 } }, { id: 2 }]
  const rows = buildRoster(site, duty, profiles, [{ assignedTo: 1 }, { assignedTo: 1 }])
  assert.deepEqual(rows.map(row => row.id), [1, 0])
  assert.equal(rows[0].jobs, 2)
  assert.deepEqual(filterRoster(rows, 'duc huy'), [rows[0]])
  assert.deepEqual(filterRoster(rows, '1,1 km'), [rows[0]])
})
