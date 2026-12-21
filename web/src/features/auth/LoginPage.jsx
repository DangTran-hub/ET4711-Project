import LoginForm from './components/LoginForm'
import AccessNotice from './components/AccessNotice'
import useLogin from './hooks/useLogin'
import './login.css'

export default function LoginPage() {
  const { status, error, submit, logout } = useLogin()

  return (
    <main className="login">
      <section className="login-card login-panel">
        <div className="login-brand">
          <svg viewBox="0 0 60 70" fill="none" stroke="currentColor" strokeWidth="5" aria-hidden="true">
            <circle cx="30" cy="22" r="4.5" />
            <path d="M13 3a25 25 0 0 0 0 39m34-39a25 25 0 0 1 0 39M20 11a14 14 0 0 0 0 22m20-22a14 14 0 0 1 0 22M28 26 13 69m19-43 14 43M17 58h25M22 44h15L21 57m2-13 15 13" />
          </svg>
          TrạmLink
        </div>
        {status === 'SIGNED_IN' ? (
          <>
            <h1 role="status">Đăng nhập thành công</h1>
            <button className="login-action" onClick={logout}>Đăng xuất</button>
          </>
        ) : (
          <LoginForm submit={submit} loading={status === 'LOADING'} error={error} />
        )}
      </section>
      <AccessNotice status={status} />
    </main>
  )
}
