import LoginPage from './features/auth/LoginPage'
import CreateTicketPage from './features/tickets/CreateTicketPage'
import useLogin from './features/auth/hooks/useLogin'

export default function App() {
  const login = useLogin()
  return login.status === 'SIGNED_IN'
    ? <CreateTicketPage logout={login.logout} />
    : <LoginPage {...login} />
}
