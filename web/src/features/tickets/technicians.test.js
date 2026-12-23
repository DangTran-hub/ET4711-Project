import test from 'node:test'
import assert from 'node:assert/strict'
import { buildRoster } from './dispatch.js'
import { LOCATION_STALE_AFTER_S } from './config.js'
import { buildDirectory, technicianView } from './technicians.js'

const limit = LOCATION_STALE_AFTER_S * 1000
const rows = buildDirectory([
  { id: 'A', isOnDuty: true, location: { lat: 21, lng: 105 }, updatedAt: { toMillis: () => 0 } },
  { id: 'B', isOnDuty: true, location: null },
], [
  { id: 'A', displayName: 'Đức Huy', isActive: true },
  { id: 'B', displayName: 'Minh', isActive: true },
], [
  { assignedTo: 'A', siteName: 'Cầu Giấy' },
  { assignedTo: 'A', siteName: 'Yên Hòa' },
])

test('counts people once across multiple jobs and keeps stale technicians on duty', () => {
  const view = technicianView(rows, limit, 'FREE', '')
  assert.deepEqual(view.counts, { ALL: 2, FREE: 1, BUSY: 1, ONLINE: 1, LOST: 1, OFFLINE: 0 })
  assert.equal(view.visible[0].id, 'B')
  assert.equal(view.visible[0].lost, true)
  assert.equal(technicianView(rows, limit + 1, 'LOST', '').visible.length, 2)
})

test('keeps off-duty, missing-location and disabled profiles visible without offering assignments', () => {
  const profiles = ['A', 'B', 'C'].map(id => ({ id, displayName: id, isActive: id !== 'C' }))
  const locations = [{ id: 'A', isOnDuty: false }, { id: 'C', isOnDuty: true }]
  const directory = buildDirectory(locations, profiles, [{ assignedTo: 'A', id: 'TK1' }])
  const { visible, counts } = technicianView(directory, limit, 'OFFLINE', '')
  assert.deepEqual(visible.map(row => row.id), ['A', 'B', 'C'])
  assert.equal(visible[0].tickets[0].id, 'TK1')
  assert.deepEqual(counts, { ALL: 3, OFFLINE: 3, ONLINE: 0, LOST: 0, FREE: 0, BUSY: 0 })
  assert.deepEqual(buildRoster(null, locations.filter(row => row.isOnDuty), profiles, []), [])
})

test('combines signal or workload filters with name, ID and station search', () => {
  for (const search of ['duc huy', 'a', 'yen hoa']) {
    assert.equal(technicianView(rows, limit, 'BUSY', search).visible[0].id, 'A')
    assert.equal(technicianView(rows, limit, 'LOST', search).visible.length, 0)
  }
})
