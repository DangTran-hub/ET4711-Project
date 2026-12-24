import { useState } from 'react'
import Icon from '../auth/components/Icon'
import Brand from './Brand'
import useAccount from './hooks/useAccount'
import './registration.css'

const fields = [
  ['displayName', 'Họ và tên', 'person', 'name'],
  ['email', 'Email', 'mail', 'email'],
  ['invitationCode', 'Mã mời', 'shield', 'off'],
  ['password', 'Mật khẩu', 'lock', 'new-password'],
  ['confirmPassword', 'Xác nhận mật khẩu', 'lock', 'new-password'],
]

export default function Registration({ back }) {
  const { busy, error, submit } = useAccount(back)
  const [visible, setVisible] = useState(false)
  return <main className="login registration">
    <section className="login-panel">
      <Brand />
      <form onSubmit={submit} aria-busy={busy}>
        <h1>Đăng ký Điều phối viên</h1>
        {fields.map(([name, label, icon, autoComplete]) => {
          const secret = icon === 'lock'
          return <div className="signup-row" key={name}>
            <label htmlFor={name}>{label}</label>
            <div className="login-field">
              <Icon name={icon} />
              <input id={name} name={name} autoComplete={autoComplete} required disabled={busy}
                type={secret && !visible ? 'password' : name === 'email' ? 'email' : 'text'}
                minLength={secret ? 8 : 1} maxLength={secret ? 128 : name === 'displayName' ? 100 : 254}
                placeholder={name === 'password' ? 'Ít nhất 8 ký tự' : undefined} />
              {name === 'password' && <button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                onClick={() => setVisible(!visible)}><Icon name="eye" crossed={visible} /></button>}
            </div>
          </div>
        })}
        {error && <p role="alert" className="access-notice">{error}</p>}
        <button className="login-action" disabled={busy}>{busy ? 'Đang đăng ký…' : 'Đăng ký'} <Icon name="arrow" /></button>
      </form>
      <button className="signup-link" disabled={busy} onClick={() => back(false)}>Quay lại đăng nhập</button>
    </section>
  </main>
}
