import assert from 'node:assert/strict'
import test from 'node:test'
import { formatTicketCode } from './formatTicketCode.js'

test('long ticket IDs display as two short groups', () => {
  assert.equal(formatTicketCode('a7K2b6Cf4nuX3Jr5m9P4'), 'SC-A7K2-M9P4')
})

test('short IDs retain all characters without overlap', () => {
  assert.equal(formatTicketCode('tk1'), 'SC-TK1')
  assert.equal(formatTicketCode('abc123'), 'SC-ABC1-23')
  assert.equal(formatTicketCode('abcd1234'), 'SC-ABCD-1234')
})
