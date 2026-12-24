import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notificationTicket } from '../src/features/auth/notificationTicket.ts';

test('only documented ticket notifications supply a detail identifier', () => {
  for (const type of ['TICKET_ASSIGNED', 'TICKET_REJECTED']) {
    assert.equal(notificationTicket({ type, ticketId: 'abc' }), 'abc');
  }
  for (const ticketId of [null, 12, ' ', 'tickets/other', undefined]) {
    assert.equal(notificationTicket({ type: 'TICKET_ASSIGNED', ticketId }), undefined);
  }
  assert.equal(notificationTicket({ type: 'CHAT', ticketId: 'abc' }), undefined);
  assert.equal(notificationTicket(null), undefined);
});
