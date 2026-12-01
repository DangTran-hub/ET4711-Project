import { useEffect, useState } from 'react'
import { getIdTokenResult, onIdTokenChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDocFromServer } from 'firebase/firestore'
import { auth, db } from './firebase'
import './App.css'

function App() {
  const [profile, setProfile] = useState(null)
  const [checking, setChecking] = useState(true)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let check = 0
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      const current = ++check
      if (!user) {
        setProfile(null)
        setChecking(false)
        setSubmitting(false)
        return
      }

      setChecking(true)
      try {
        const { claims } = await getIdTokenResult(user)
        if (current !== check) return
        if (claims.role !== 'DISPATCHER') {
          setMessage('Access denied. Sign in with a dispatcher account.')
          await signOut(auth)
          return
        }

        const result = await getDocFromServer(doc(db, 'users', user.uid))
        if (current !== check) return
        setProfile(result.data())
      } catch (error) {
        if (current !== check) return
        setMessage(error.code === 'permission-denied'
          ? 'Access denied. This account is inactive.'
          : 'Unable to verify your session. Try signing in again.')
        await signOut(auth)
      } finally {
        if (current === check) {
          setChecking(false)
          setSubmitting(false)
        }
      }
    })
    return () => { ++check; unsubscribe() }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setMessage('')
    setSubmitting(true)
    try {
      await signInWithEmailAndPassword(auth, data.get('email').trim(), data.get('password'))
    } catch {
      setMessage('Unable to sign in. Check your credentials and connection.')
      setSubmitting(false)
    }
  }

  return (
    <main className="signin-card">
      <p className="app-name">Field Service</p>
      <h1>{profile && !checking ? 'Dispatcher workspace' : 'Dispatcher sign-in'}</h1>
      {checking ? <p role="status">Verifying session…</p> : profile ? (
        <>
          <p>Signed in as <strong>{profile.displayName}</strong>.</p>
          <button type="button" onClick={() => { setMessage(''); void signOut(auth) }}>Sign out</button>
        </>
      ) : (
        <form onSubmit={handleSubmit}>
          <label>Email <input name="email" type="email" autoComplete="username" required /></label>
          <label>Password <input name="password" type="password" autoComplete="current-password" required /></label>
          {message && <p className="error" role="alert">{message}</p>}
          <button disabled={submitting} type="submit">{submitting ? 'Signing in…' : 'Sign in'}</button>
        </form>
      )}
    </main>
  )
}

export default App
