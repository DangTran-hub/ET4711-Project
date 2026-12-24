import assert from 'node:assert/strict'
import test from 'node:test'
import { formatTimeAgo } from './formatTimeAgo.js'

test('shows the largest completed unit for technician updates', () => {
  for (const [seconds, expected] of [
    [-1, 'Vừa xong'], [0, 'Vừa xong'], [1, '1 giây trước'],
    [59.999, '59 giây trước'], [60, '1 phút trước'],
    [3599, '59 phút trước'], [3600, '1 giờ trước'],
    [86399, '23 giờ trước'], [86400, '1 ngày trước'],
    [1231421, '14 ngày trước'],
  ]) {
    assert.equal(formatTimeAgo(1000, 1000 + seconds * 1000), expected)
  }
})
