const { FieldValue } = require('firebase-admin/firestore')

async function provisionUser(auth, db, { email, displayName, password, role }, guard) {
  const { uid } = await auth.createUser({ email, displayName, password })
  try {
    await auth.setCustomUserClaims(uid, { role })
    const ref = db.collection('users').doc(uid)
    const profile = {
      email, displayName, role, isActive: true,
      createdAt: FieldValue.serverTimestamp(),
      schemaVersion: 1,
    }
    if (guard) {
      await db.runTransaction(async tx => {
        await guard(tx)
        tx.create(ref, profile)
      })
    } else {
      await ref.create(profile)
    }
    return uid
  } catch (error) {
    // Only roll back the Auth account created by this invocation.
    try {
      await auth.deleteUser(uid)
    } catch {
      console.error('Rollback failed. Check Auth and users/' + uid + ' manually.')
    }
    throw error
  }
}

module.exports = { provisionUser }
