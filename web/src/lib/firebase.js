import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, initializeAuth, inMemoryPersistence } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const setting = import.meta.env.VITE_USE_FIREBASE_EMULATORS
if (setting !== undefined && setting !== 'true' && setting !== 'false') {
  throw new Error('VITE_USE_FIREBASE_EMULATORS must be true or false')
}

const local = setting === undefined ? import.meta.env.DEV : setting === 'true'
const projectId = local ? 'demo-et4711' : import.meta.env.VITE_FIREBASE_PROJECT_ID
const apiKey = local ? 'demo-key' : import.meta.env.VITE_FIREBASE_API_KEY
if (!projectId || !apiKey) {
  throw new Error('Set VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY for Firebase Cloud')
}

const app = initializeApp({ projectId, apiKey })

export const auth = initializeAuth(app, { persistence: inMemoryPersistence })
export const db = getFirestore(app)

if (local) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
