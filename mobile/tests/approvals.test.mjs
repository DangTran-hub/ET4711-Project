import assert from 'node:assert/strict';
import { test } from 'node:test';
import { confirmedApproval, removedTickets } from '../src/features/tickets/approvals.ts';

test('reconnect checks only tickets missing from the current active list', () => {
  const cached = [{ id: 'a' }, { id: 'b' }];
  assert.deepEqual(removedTickets(cached, [{ id: 'b' }, { id: 'c' }]), ['a']);
  assert.deepEqual(removedTickets([], cached), []);
});

test('only confirmed approval belonging to the technician produces a notice', () => {
  const ticket = { assignedTo: 'me', deviceName: 'Camera', status: 'APPROVED' };
  assert.equal(confirmedApproval('me', 'a'), null);
  assert.equal(confirmedApproval('other', 'a', ticket), null);
  assert.equal(confirmedApproval('me', 'a', { ...ticket, status: 'REJECTED' }), null);
  assert.deepEqual(confirmedApproval('me', 'a', ticket), { ticketId: 'a', deviceName: 'Camera', siteName: null });
});
