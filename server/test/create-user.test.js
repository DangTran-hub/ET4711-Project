const test = require('node:test')
const assert = require('node:assert/strict')
const { parseOptions, provisionUser } = require('../scripts/create-user')

const args = ['dispatcher@example.test', 'Test Dispatcher', 'DISPATCHER']
const cloud = { GCLOUD_PROJECT: 'test-project', ET4711_NEW_USER_PASSWORD: 'test-only' }
const local = {
  ...cloud,
  GCLOUD_PROJECT: 'demo-et4711',
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
}

test('cloud requires explicit selection and both services must target the same environment', () => {
  assert.equal(parseOptions(args, local).projectId, 'demo-et4711')
  assert.equal(parseOptions([...args, '--cloud'], cloud).projectId, 'test-project')
  assert.throws(() => parseOptions(args, cloud))
  for (const host of ['FIREBASE_AUTH_EMULATOR_HOST', 'FIRESTORE_EMULATOR_HOST']) {
    assert.throws(() => parseOptions(args, { ...local, [host]: '' }))
    assert.throws(() => parseOptions([...args, '--cloud'], { ...cloud, [host]: local[host] }))
  }
})

test('only documented roles are accepted and a password is required', () => {
  assert.throws(() => parseOptions([...args.slice(0, 2), 'ADMIN'], local))
  assert.throws(() => parseOptions(args, { ...local, ET4711_NEW_USER_PASSWORD: '' }))
  assert.equal(parseOptions([...args.slice(0, 2), 'TECHNICIAN'], local).role, 'TECHNICIAN')
})

test('a failed profile write rolls back only the newly created account', async () => {
  const deleted = []
  const auth = {
    createUser: async () => ({ uid: 'new' }),
    setCustomUserClaims: async (uid, claims) => {
      assert.equal(uid, 'new')
      assert.deepEqual(claims, { role: 'DISPATCHER' })
    },
    deleteUser: async uid => deleted.push(uid),
  }
  const db = { collection: () => ({ doc: () => ({ create: async () => { throw Error('write failed') } }) }) }
  const options = parseOptions(args, local)
  await assert.rejects(provisionUser(auth, db, options), /write failed/)
  auth.createUser = async () => { throw Error('duplicate') }
  await assert.rejects(provisionUser(auth, db, options), /duplicate/)
  assert.deepEqual(deleted, ['new'])
})
