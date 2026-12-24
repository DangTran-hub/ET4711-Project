import { lazy, Suspense } from 'react'
import LoginPage from './features/auth/LoginPage'
import useLogin from './features/auth/hooks/useLogin'

const TicketsPage = lazy(() => import('./features/tickets/TicketsPage'))

export default function App() {
  const login = useLogin()
  return login.status === 'SIGNED_IN'
    ? <Suspense fallback={<p role="status">Đang tải…</p>}><TicketsPage profile={login.profile} logout={login.logout} /></Suspense>
    : <LoginPage {...login} />
}
