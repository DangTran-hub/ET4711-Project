const { getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');

function localFirebase() {
  const projectId = process.env.GCLOUD_PROJECT;
  const hosts = [
    process.env.FIREBASE_AUTH_EMULATOR_HOST,
    process.env.FIRESTORE_EMULATOR_HOST,
    process.env.FIREBASE_STORAGE_EMULATOR_HOST,
  ];

  if (projectId !== 'demo-et4711' || hosts.some((host) => !/^127\.0\.0\.1:\d+$/.test(host))) {
    throw new Error('Set GCLOUD_PROJECT=demo-et4711 and all three loopback emulator hosts.');
  }
  if (process.env.STORAGE_EMULATOR_HOST
    && process.env.STORAGE_EMULATOR_HOST !== `http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST}`) {
    throw new Error('STORAGE_EMULATOR_HOST must match FIREBASE_STORAGE_EMULATOR_HOST.');
  }

  const app = getApps().find(({ name }) => name === projectId)
    ?? initializeApp({ projectId, storageBucket: `${projectId}.appspot.com` }, projectId);

  return {
    auth: getAuth(app),
    db: getFirestore(app),
    bucket: getStorage(app).bucket(),
  };
}

module.exports = { localFirebase };
