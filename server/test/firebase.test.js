const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const app = require('../index');
const { localFirebase } = require('../firebase');
const { createUser } = require('../scripts/create-user');

const runEmulatorTest = process.env.GCLOUD_PROJECT === 'demo-et4711' && process.env.FIREBASE_AUTH_EMULATOR_HOST
  ? test
  : test.skip;

runEmulatorTest('real emulator identities gate requests and Admin connects to all three services', async (t) => {
  const { auth, db, bucket } = localFirebase();
  const server = createServer(app).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const endpoint = `http://127.0.0.1:${server.address().port}/api/v1/devices/token`;
  const password = randomUUID();

  async function identity(role) {
    const email = `${randomUUID()}@example.test`;
    const uid = await createUser({ email, displayName: role ?? 'No role', password, role: role ?? 'TECHNICIAN' });
    if (!role) await auth.setCustomUserClaims(uid, null);
    const url = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200);
    return { uid, token: (await response.json()).idToken };
  }

  function register(token, fcmToken = 'local-test-token') {
    return fetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ fcmToken }),
    });
  }

  async function expectError(response, status, code) {
    assert.equal(response.status, status);
    assert.equal((await response.json()).error.code, code);
  }

  const technician = await identity('TECHNICIAN');
  const dispatcher = await identity('DISPATCHER');
  const noRole = await identity();
  assert.equal((await auth.getUser(technician.uid)).customClaims.role, 'TECHNICIAN');
  const profile = (await db.doc(`users/${technician.uid}`).get()).data();
  assert.equal(profile.isActive, true);
  assert.equal(profile.schemaVersion, 1);
  assert.equal(typeof profile.createdAt.toDate, 'function');

  await expectError(await register(), 401, 'UNAUTHENTICATED');
  await expectError(await register('invalid-token'), 401, 'UNAUTHENTICATED');
  await expectError(await register(noRole.token), 403, 'FORBIDDEN_ROLE');
  await expectError(await register(dispatcher.token, ' '), 400, 'INVALID_BODY');
  assert.equal((await register(dispatcher.token)).status, 204);
  const repeated = await Promise.all([register(technician.token), register(technician.token)]);
  assert.deepEqual(repeated.map((response) => response.status), [204, 204]);
  assert.deepEqual((await db.doc(`deviceTokens/${technician.uid}`).get()).data().tokens, ['local-test-token']);

  await db.doc(`users/${technician.uid}`).update({ isActive: false });
  await expectError(await register(technician.token), 403, 'ACCOUNT_INACTIVE');
  await db.doc(`users/${technician.uid}`).delete();
  await expectError(await register(technician.token), 403, 'ACCOUNT_INACTIVE');

  const object = bucket.file(`integration/${randomUUID()}.jpg`);
  await object.save(Buffer.from([255, 216, 255, 217]), { contentType: 'image/jpeg' });
  assert.equal((await object.getMetadata())[0].contentType, 'image/jpeg');
  await object.delete();
});
