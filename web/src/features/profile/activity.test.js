import test from 'node:test'
import assert from 'node:assert/strict'
import { ticketActivity } from './activity.js'

test('counts all tickets created by this dispatcher, including archived tickets', () => {
  const tickets = [
    { createdBy: 'a', status: 'ARCHIVED', assignedTo: null },
    { createdBy: 'a', status: 'APPROVED', assignedTo: 't' },
    { createdBy: 'a', status: 'PENDING_REVIEW', assignedTo: 't' },
    { createdBy: 'b', status: 'APPROVED', assignedTo: 't' },
  ]
  assert.deepEqual(ticketActivity(tickets, 'a'), { created: 3, assigned: 2, pending: 1, approved: 1 })
  assert.equal(ticketActivity(tickets, 'c').created, 0)
})
