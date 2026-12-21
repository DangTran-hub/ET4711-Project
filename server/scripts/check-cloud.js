const { randomUUID } = require('node:crypto')
const { deleteApp, getApp } = require('firebase-admin/app')
const { connectFirebase } = require('../src/config/firebase')

async function checkCloud() {
  const { auth, db, projectId } = connectFirebase()
  try {
    // Probe random IDs so the check needs no real user or ticket data.
    try {
      await auth.getUser(randomUUID())
    } catch (error) {
      if (error.code !== 'auth/user-not-found') throw error
    }
    console.log('Firebase Auth reachable.')
    await db.collection('tickets').doc().get()
    console.log('Firestore read succeeded for', projectId)
  } finally {
    await deleteApp(getApp())
  }
}

checkCloud().catch(error => {
  if (error.cause === 'EMULATOR_SETTINGS') {
    console.error('Clear emulator hosts and select a cloud project.')
  } else if (/default credentials|credential implementation|ENOENT|does not exist/i.test(error.message)) {
    console.error('Application Default Credentials are unavailable to this server process.')
  } else {
    console.error('Cloud check failed. Verify project, ADC and permissions.', error.code || error.name)
  }
  process.exitCode = 1
})
