import logo from '../../assets/logo.png'
import LoginForm from './components/LoginForm'
import './login.css'

export default function LoginPage({ status, error, submit }) {
  return (
    <main className="login">
      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-brand">
          <img src={logo} alt="TrạmLink · Hệ thống điều phối & nghiệm thu bảo trì" />
        </div>
        <LoginForm submit={submit} status={status} error={error} />
      </section>
    </main>
  )
}
