const { initializeApp, applicationDefault } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore } = require('firebase-admin/firestore')

function cloudProject(env) {
  const projectId = env.GCLOUD_PROJECT?.trim() || env.GOOGLE_CLOUD_PROJECT?.trim() || 'et4711-project'
  if (projectId.startsWith('demo-') || env.FIREBASE_AUTH_EMULATOR_HOST || env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Ticket API requires Firebase Cloud. Clear emulator settings before starting.', {
      cause: 'EMULATOR_SETTINGS',
    })
  }
  return projectId
}

function connectFirebase() {
  const projectId = cloudProject(process.env)
  const app = initializeApp({ projectId, credential: applicationDefault() })
  return { projectId, auth: getAuth(app), db: getFirestore(app) }
}

module.exports = { cloudProject, connectFirebase }
