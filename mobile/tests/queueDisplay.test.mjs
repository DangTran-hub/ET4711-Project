import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupQueue, queueStatus } from '../src/features/tickets/queueDisplay.ts';

const failed = { ticketId: 'A', type: 'CHECK_IN', status: 'FAILED_PERMANENT', lastErrorCode: 'NETWORK' };
const photo = { ticketId: 'A', type: 'UPLOAD_PHOTO', status: 'BLOCKED', lastErrorCode: null };

test('sync distinguishes photo transfer, report verification and connection loss', () => {
  const task = { ...photo, status: 'SYNCING' };
  assert.equal(queueStatus(task, true).title, 'Đang tải ảnh lên');
  assert.match(queueStatus({ ...task, type: 'SUBMIT_REPORT' }, true).message, /máy chủ/);
  assert.equal(queueStatus(task, false).title, 'Chờ kết nối');
});

test('invalid submitted evidence offers repair only after failure and while online', () => {
  for (const lastErrorCode of ['INVALID_BODY', 'PHOTO_HASH_MISMATCH']) {
    const task = { ...failed, type: 'SUBMIT_REPORT', lastErrorCode };
    assert.equal(queueStatus(task, true, true).retryUpload, true);
    assert.equal(queueStatus(task, false, true).retryUpload, false);
    assert.ok(!queueStatus({ ...task, status: 'SYNCING' }, true, true).retryUpload);
    assert.ok(!queueStatus({ ...task, lastErrorCode: 'INVALID_STATE_TRANSITION' }, true, true).retryUpload);
  }
});

test('storage failure distinguishes submitted reports from drafts and permits an online retry', () => {
  const task = { ...photo, status: 'FAILED_PERMANENT', lastErrorCode: 'storage/quota-exceeded' };
  const saved = queueStatus(task, true, true);
  assert.match(saved.message, /điều phối viên chưa nhận/);
  assert.match(saved.message, /thanh toán/);
  assert.equal(saved.retryUpload, true);
  assert.equal(queueStatus(task, false, true).retryUpload, false);
  assert.match(queueStatus(task, true).message, /tiếp tục chụp/);
  assert.ok(!queueStatus(photo, true).retryUpload);
});

test('keeps ticket order and summarizes repeated blocked uploads under the failed step', () => {
  const second = { ...photo, ticketId: 'B', status: 'PENDING' };
  const groups = groupQueue([failed, second, photo, photo]);
  assert.deepEqual(groups.map(group => group.first), [failed, second]);
  assert.equal(groups[0].blocked, 2);
  assert.equal(groups[0].counts.get('Ảnh nghiệm thu'), 2);
  assert.equal(groups[1].blocked, 0);
  assert.deepEqual(groupQueue([]), []);
});

test('only network check-in failures offer a manual resend while online', () => {
  for (const status of ['FAILED_RETRYABLE', 'FAILED_PERMANENT']) {
    const task = { ...failed, status };
    assert.equal(queueStatus(task, true).retry, true);
    assert.ok(!queueStatus(task, false).retry);
    assert.ok(!queueStatus({ ...task, type: 'UPLOAD_PHOTO' }, true).retry);
  }
  assert.ok(!queueStatus({ ...failed, status: 'SYNCING' }, true).retry);
});

test('location errors explain recovery offline and unknown codes stay hidden', () => {
  for (const lastErrorCode of ['OUT_OF_GEOFENCE', 'GPS_ACCURACY_TOO_LOW']) {
    const result = queueStatus({ ...failed, lastErrorCode }, false);
    assert.ok(!result.retry);
    assert.match(result.message, /xác nhận lại vị trí và chụp lại ảnh/);
  }
  assert.doesNotMatch(queueStatus({ ...failed, lastErrorCode: 'INTERNAL' }, true).message, /INTERNAL/);
  assert.equal(queueStatus({ ...photo, status: 'PENDING' }, false).title, 'Chờ kết nối');
});
