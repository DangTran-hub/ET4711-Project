import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { canWork, nextTaskSql, retryDelay, retryCheckInSql, retryPhotoSql } from '../src/features/sync-queue/policy.ts';

test('a failed BEFORE upload leaves capture open but preserves check-in and submission locks', () => {
  for (const status of ['IN_PROGRESS', 'REJECTED']) {
    assert.equal(canWork(status, true, false, true, 'UPLOAD_PHOTO'), true);
    assert.equal(canWork(status, true, true, true, 'UPLOAD_PHOTO'), false);
  }
  assert.equal(canWork('ASSIGNED', true, false, true, 'CHECK_IN'), false);
  assert.equal(canWork('PENDING_REVIEW', true, false, true, 'UPLOAD_PHOTO'), false);
  assert.equal(canWork('APPROVED', true, false, true, 'UPLOAD_PHOTO'), false);
});

test('photo retry preserves the original file and upload order', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE sync_queue(seq INTEGER PRIMARY KEY, uid, ticketId, type, status, attemptCount, nextRetryAt, lastErrorCode, payload);
    INSERT INTO sync_queue VALUES (1,'me','A','UPLOAD_PHOTO','FAILED_PERMANENT',1,0,'storage/unauthorized','before.jpg'),
    (2,'me','A','UPLOAD_PHOTO','PENDING',0,0,NULL,'after.jpg');`);
  const retry = db.prepare(retryPhotoSql);
  const next = db.prepare(nextTaskSql);
  assert.equal(retry.run('other', 'A').changes, 0);
  assert.equal(retry.run('me', 'B').changes, 0);
  assert.equal(next.get('me'), undefined);
  assert.equal(retry.run('me', 'A').changes, 1);
  assert.equal(next.get('me').payload, 'before.jpg');
  db.exec("UPDATE sync_queue SET status='DONE' WHERE seq=1");
  assert.equal(next.get('me').payload, 'after.jpg');
  db.close();
});

test('manual network retry preserves evidence and excludes rejected or unrelated check-ins', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE sync_queue(uid, ticketId, type, status, attemptCount, nextRetryAt, lastErrorCode, id, payload);
    INSERT INTO sync_queue VALUES ('me','A','CHECK_IN','FAILED_PERMANENT',8,123,'NETWORK','original','gps'),
      ('me','B','CHECK_IN','FAILED_PERMANENT',1,0,'OUT_OF_GEOFENCE','other','gps');`);
  const retry = db.prepare(retryCheckInSql);
  assert.equal(retry.run('other', 'A').changes, 0);
  assert.equal(retry.run('me', 'B').changes, 0);
  assert.equal(retry.run('me', 'A').changes, 1);
  assert.equal(retry.run('me', 'A').changes, 0);
  const row = db.prepare("SELECT * FROM sync_queue WHERE ticketId='A'").get();
  assert.deepEqual([row.status, row.id, row.payload, row.attemptCount], ['PENDING', 'original', 'gps', 0]);
  db.close();
});
import { SYNC_MAX_ATTEMPTS, SYNC_RETRY_BACKOFF_S } from '../src/config/constants.ts';

test('a delayed check-in holds its photos and report without blocking another ticket', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE sync_queue(seq INTEGER PRIMARY KEY, uid TEXT, ticketId TEXT, status TEXT, nextRetryAt INTEGER);
    INSERT INTO sync_queue VALUES (1,'other','A','PENDING',0), (2,'me','A','FAILED_RETRYABLE',100),
      (3,'me','A','PENDING',0), (4,'me','A','PENDING',0), (5,'me','B','PENDING',0);`);
  const next = () => db.prepare(nextTaskSql).get('me')?.seq;
  assert.equal(next(), 5);
  db.exec("UPDATE sync_queue SET status='DONE' WHERE seq=5");
  assert.equal(next(), 2);
  db.exec("UPDATE sync_queue SET status='FAILED_PERMANENT' WHERE seq=2");
  assert.equal(next(), undefined);
  db.exec("UPDATE sync_queue SET status='DONE' WHERE seq=2");
  assert.equal(next(), 3);
  db.exec("UPDATE sync_queue SET status='DONE' WHERE seq=3");
  assert.equal(next(), 4);
  db.close();
});

test('a local check-in unlocks capture until rejection or report submission', () => {
  assert.equal(canWork('ASSIGNED', false, false, false), false);
  assert.equal(canWork('ASSIGNED', true, false, false), true);
  assert.equal(canWork('ASSIGNED', true, false, true), false);
  assert.equal(canWork('IN_PROGRESS', true, true, false), false);
  assert.equal(canWork('PENDING_REVIEW', true, false, false), false);
  assert.equal(canWork('REJECTED', false, false, false), true);
});

test('retry limits, jitter and Retry-After apply only to transient failures', () => {
  const delay = (error, attempt = 1) => retryDelay(error, attempt, SYNC_MAX_ATTEMPTS, SYNC_RETRY_BACKOFF_S, 0);
  assert.equal(delay({ status: 422, code: 'OUT_OF_GEOFENCE' }), null);
  assert.equal(delay({ status: 401 }), null);
  assert.equal(delay({ status: 429, retryAfter: '120' }), 120000);
  assert.equal(delay({ status: 503 }, SYNC_MAX_ATTEMPTS), null);
  for (const error of [{ status: 500 }, { code: 'NETWORK' }, { code: 'PHOTO_NOT_FOUND' }]) {
    const ms = delay(error);
    assert.ok(ms >= 4000 && ms <= 6000);
  }
});
