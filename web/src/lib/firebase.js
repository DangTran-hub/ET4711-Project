import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, initializeAuth, inMemoryPersistence } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const chatDemo = import.meta.env.DEV && import.meta.env.MODE === 'chat'
const projectId = chatDemo ? 'demo-et4711' : import.meta.env.VITE_FIREBASE_PROJECT_ID || 'et4711-project'
const apiKey = chatDemo ? 'demo-key' : import.meta.env.VITE_FIREBASE_API_KEY
if (!chatDemo && (projectId.startsWith('demo-') || !apiKey)) {
  throw new Error('Set VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY for Firebase Cloud')
}

const storageBucket = chatDemo ? 'demo-et4711.appspot.com' : import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || projectId + '.firebasestorage.app'
const app = initializeApp({ projectId, apiKey, storageBucket })

export const auth = initializeAuth(app, { persistence: inMemoryPersistence })
export const db = getFirestore(app)
if (chatDemo) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
