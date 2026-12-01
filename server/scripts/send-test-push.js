const { applicationDefault, initializeApp } = require('firebase-admin/app');
const { getMessaging } = require('firebase-admin/messaging');
const { localFirebase } = require('../firebase');

async function main() {
  const [projectId, uid] = process.argv.slice(2);
  if (!projectId || projectId.startsWith('demo-') || projectId !== process.env.ET4711_PUSH_TEST_PROJECT || !uid || uid.includes('/')) {
    throw new Error('Pass the dedicated Firebase project ID and technician UID. Set ET4711_PUSH_TEST_PROJECT to that same project ID.');
  }

  const { auth, db } = localFirebase();
  const [user, profile, registration] = await Promise.all([
    auth.getUser(uid),
    db.doc(`users/${uid}`).get(),
    db.doc(`deviceTokens/${uid}`).get(),
  ]);
  const tokens = registration.data()?.tokens;
  if (user.customClaims?.role !== 'TECHNICIAN' || profile.data()?.isActive !== true || tokens?.length !== 1) {
    throw new Error('Use an active demo technician with exactly one registered device.');
  }

  const pushApp = initializeApp({ projectId, credential: applicationDefault() }, 'push-test');
  const messageId = await getMessaging(pushApp).send({
    token: tokens[0],
    notification: { title: 'Field Service FCM test', body: 'The Android development build received a test notification.' },
    android: { notification: { channelId: 'field-service' } },
  });
  console.log(messageId);
}

main().catch((error) => {
  console.error(error.code ?? error.message);
  process.exitCode = 1;
});
