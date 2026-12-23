import { useState } from 'react'
import Icon from './Icon'
import AccessNotice from './AccessNotice'

export default function LoginForm({ submit, status, error }) {
  const [visible, setVisible] = useState(false)
  const loading = status === 'LOADING'

  return (
    <form onSubmit={submit} aria-busy={loading}>
      <h1 id="login-title">Đăng nhập</h1>
      <p className="login-description">Dành cho điều phối viên bảo trì</p>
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
          autoComplete="current-password" placeholder="Nhập mật khẩu"
          required disabled={loading} />
        <button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          onClick={() => setVisible(!visible)}>
          <Icon name="eye" crossed={visible} />
        </button>
      </div>
      <AccessNotice status={status} error={error} />
      <button className="login-action" disabled={loading}>
        {loading ? 'Đang đăng nhập…' : <>Đăng nhập <Icon name="arrow" /></>}
      </button>
    </form>
  )
}
