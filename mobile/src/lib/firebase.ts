import { getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAuth, inMemoryPersistence } from 'firebase/auth';
import { initializeFirestore, memoryLocalCache } from 'firebase/firestore';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID + '.firebasestorage.app',
};

function createClient() {
  const app = getApps().length ? getApp() : initializeApp(config);
  return {
    auth: initializeAuth(app, { persistence: inMemoryPersistence }),
    db: initializeFirestore(app, { localCache: memoryLocalCache() }),
  };
}

let client: ReturnType<typeof createClient>;

export function getFirebase() {
  if (!config.apiKey || !config.projectId || !config.appId) return null;
  return client ??= createClient();
}
