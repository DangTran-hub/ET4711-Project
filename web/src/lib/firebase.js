import { initializeApp } from 'firebase/app'
import { initializeAuth, inMemoryPersistence } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'et4711-project'
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY
if (projectId.startsWith('demo-') || !apiKey) {
  throw new Error('Set VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY for Firebase Cloud')
}

const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || projectId + '.firebasestorage.app'
const app = initializeApp({ projectId, apiKey, storageBucket })

export const auth = initializeAuth(app, { persistence: inMemoryPersistence })
export const db = getFirestore(app)
