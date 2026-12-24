import { useState } from 'react'
import logo from '../../assets/logo.png'
import LoginForm from './components/LoginForm'
import './login.css'
import Registration from '../accounts/Registration'

export default function LoginPage({ status, error, submit }) {
  const [mode, setMode] = useState('LOGIN')
  if (mode === 'REGISTER') return <Registration back={created => setMode(created ? 'CREATED' : 'LOGIN')} />
  return (
    <main className="login">
      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-brand">
          <img src={logo} alt="TrạmLink · Hệ thống điều phối & nghiệm thu bảo trì" />
        </div>
        {mode === 'CREATED' && status === 'IDLE' && <p className="signup-success" role="status">Đã tạo tài khoản. Vui lòng đăng nhập.</p>}
        <LoginForm submit={submit} status={status} error={error} />
        <button className="signup-link" disabled={status === 'LOADING'} onClick={() => setMode('REGISTER')}>Đăng ký Điều phối viên</button>
      </section>
    </main>
  )
}
