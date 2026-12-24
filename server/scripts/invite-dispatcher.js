const { initializeApp, deleteApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
const { provisioningProject } = require('./create-user')
const { issueInvitation } = require('../src/features/accounts/invitations')

async function main() {
  const args = process.argv.slice(2)
  if (args.length && (args.length !== 1 || args[0] !== '--cloud')) {
    throw new Error('Usage: node server/scripts/invite-dispatcher.js [--cloud]')
  }
  const app = initializeApp({ projectId: provisioningProject(args[0], process.env) })
  try {
    console.log(await issueInvitation(getFirestore(app)))
  } finally {
    await deleteApp(app)
  }
}

main().catch(error => {
  console.error('Invitation failed:', error.code ?? error.message)
  process.exitCode = 1
})
