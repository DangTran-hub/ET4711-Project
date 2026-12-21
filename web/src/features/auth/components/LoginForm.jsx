import { useState } from 'react'
import Icon from './Icon'

export default function LoginForm({ submit, loading, error }) {
  const [visible, setVisible] = useState(false)

  return (
    <form onSubmit={submit} aria-busy={loading}>
      <h1>Đăng nhập Điều phối viên</h1>
      <label htmlFor="email">Email</label>
      <div className="login-field">
        <Icon name="mail" />
        <input id="email" name="email" type="email" autoComplete="username"
          placeholder="dieuphoi@tramlink.vn" required disabled={loading} />
      </div>
      <label htmlFor="password">Mật khẩu</label>
      <div className="login-field">
        <Icon name="lock" />
        <input id="password" name="password" type={visible ? 'text' : 'password'}
          autoComplete="current-password" placeholder={visible ? '' : '•••••••••••'}
          required disabled={loading} />
        <button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          onClick={() => setVisible(!visible)}>
          <Icon name="eye" crossed={visible} />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="login-action" disabled={loading}>
        {loading ? 'Đang đăng nhập…' : 'Đăng nhập'} <Icon name="arrow" />
      </button>
    </form>
  )
}
