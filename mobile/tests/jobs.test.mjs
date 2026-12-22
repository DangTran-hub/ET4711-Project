import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haversine } from '../src/utils/haversine.ts';
import { countdown, statuses } from '../src/features/tickets/jobs.ts';

test('distances are measured in meters, including across the date line', () => {
  const a = { lat: 0, lng: 179.999 };
  assert.equal(haversine(a, a), 0);
  assert.equal(Math.round(haversine(a, { lat: 0, lng: -179.999 })), 222);
  assert.equal(Math.round(haversine({ lat: 21.0285, lng: 105.8019 },
    { lat: 21.028878, lng: 105.8019 })), 42);
});

test('SLA counts the final partial second and never wraps to negative time', () => {
  assert.equal(countdown(4356000), '01:12:36');
  assert.equal(countdown(1), '00:00:01');
  assert.equal(countdown(0), 'Quá hạn');
  assert.equal(countdown(-100), 'Quá hạn');
});

test('only current work appears in the technician filters', () => {
  assert.deepEqual(Object.keys(statuses), ['ASSIGNED', 'IN_PROGRESS', 'REJECTED', 'PENDING_REVIEW']);
});
