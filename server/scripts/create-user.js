const { FieldValue } = require('firebase-admin/firestore');
const { localFirebase } = require('../firebase');
const { roles } = require('../authorization');

async function createUser({ email, displayName, password, role }, firebase = localFirebase()) {
  if (!email?.trim() || !displayName?.trim() || !password || !roles.includes(role)) {
    throw new Error('Supply an email, display name, password, and a documented role.');
  }

  const { auth, db } = firebase;
  const user = await auth.createUser({ email: email.trim(), displayName: displayName.trim(), password });
  try {
    await auth.setCustomUserClaims(user.uid, { role });
    await db.doc(`users/${user.uid}`).create({
      displayName: user.displayName,
      email: user.email,
      role,
      isActive: true,
      createdAt: FieldValue.serverTimestamp(),
      schemaVersion: 1,
    });
  } catch (error) {
    try {
      await auth.deleteUser(user.uid);
    } catch {
      throw new Error(`Provisioning and rollback failed for uid ${user.uid}. Inspect its Auth account and profile before retrying.`, { cause: error });
    }
    throw error;
  }
  return user.uid;
}

async function main() {
  const [email, displayName, role] = process.argv.slice(2);
  const password = process.env.ET4711_NEW_USER_PASSWORD;
  const uid = await createUser({ email, displayName, password, role });
  console.log(`Provisioned ${role} with uid ${uid}`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { createUser };
