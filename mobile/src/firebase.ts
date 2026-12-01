import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, initializeAuth } from 'firebase/auth';
// @ts-expect-error Firebase 13.4's public declaration omits this React Native export.
import { getReactNativePersistence } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

const host = '127.0.0.1';
const projectId = 'demo-et4711';
const app = initializeApp({ apiKey: 'demo-api-key', projectId, storageBucket: `${projectId}.appspot.com` });

export const auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
connectAuthEmulator(auth, `http://${host}:9099`);

export const db = getFirestore(app);
connectFirestoreEmulator(db, host, 8080);

export const storage = getStorage(app);
connectStorageEmulator(storage, host, 9199);
export const apiUrl = `http://${host}:3000/api/v1`;
