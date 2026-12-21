import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDocFromServer } from 'firebase/firestore'
import { auth, db } from '../../../lib/firebase'

async function checkDispatcher(user) {
  const { claims } = await user.getIdTokenResult()
  if (claims.role !== 'DISPATCHER') return 'FORBIDDEN_ROLE'

  try {
    const profile = await getDocFromServer(doc(db, 'users', user.uid))
    if (profile.data()?.isActive !== true) return 'ACCOUNT_INACTIVE'
    return 'SIGNED_IN'
  } catch (error) {
    // Inactive and missing profiles cannot read their own document under the rules.
    if (error.code === 'permission-denied') return 'ACCOUNT_INACTIVE'
    throw error
  }
}

export async function signInDispatcher(email, password) {
  const { user } = await signInWithEmailAndPassword(auth, email, password)
  let status
  try {
    status = await checkDispatcher(user)
    return status
  } finally {
    if (status !== 'SIGNED_IN') await signOut(auth)
  }
}

export function signOutDispatcher() {
  return signOut(auth)
}
