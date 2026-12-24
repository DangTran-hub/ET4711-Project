const { initializeApp, deleteApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore } = require('firebase-admin/firestore')
const { provisionUser } = require('../src/features/accounts/provisionUser')

function parseOptions(args, env) {
  const [email, displayName, role, flag] = args
  if (!email?.trim() || !displayName?.trim() || !['DISPATCHER', 'TECHNICIAN'].includes(role)
    || args.length > 4 || (flag !== undefined && flag !== '--cloud')) {
    throw new Error('Usage: node server/scripts/create-user.js EMAIL "DISPLAY NAME" DISPATCHER|TECHNICIAN [--cloud]')
  }

  const projectId = provisioningProject(flag, env)
  if (!env.ET4711_NEW_USER_PASSWORD) throw new Error('Set ET4711_NEW_USER_PASSWORD.')
  return { projectId, email: email.trim(), displayName: displayName.trim(), role, password: env.ET4711_NEW_USER_PASSWORD }
}

function provisioningProject(flag, env) {
  const projectId = env.GCLOUD_PROJECT?.trim()
  const cloud = flag === '--cloud'
  if (cloud) {
    if (!projectId || projectId.startsWith('demo-')) {
      throw new Error('Set GCLOUD_PROJECT to your Firebase Cloud project ID.')
    }
    if (env.FIREBASE_AUTH_EMULATOR_HOST || env.FIRESTORE_EMULATOR_HOST) {
      throw new Error('Clear the Auth and Firestore emulator variables before using --cloud.')
    }
  } else if (projectId !== 'demo-et4711' || !env.FIREBASE_AUTH_EMULATOR_HOST || !env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Local provisioning requires demo-et4711 and both emulator hosts. See web/README.md.')
  }

  return projectId
}

async function main() {
  const options = parseOptions(process.argv.slice(2), process.env)
  const app = initializeApp({ projectId: options.projectId })
  try {
    const uid = await provisionUser(getAuth(app), getFirestore(app), options)
    console.log('Created', options.role, uid, 'in', options.projectId)
  } finally {
    await deleteApp(app)
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error('Provisioning failed:', error.code ?? error.message)
    process.exitCode = 1
  })
}

module.exports = { parseOptions, provisionUser, provisioningProject }
