import { useState } from 'react'
import { GEOFENCE_RADIUS_M } from '../tickets/config'
import Icon from '../auth/components/Icon'
import useAccount from './hooks/useAccount'
import './technician.css'

function generatePassword() {
  return Array.from(crypto.getRandomValues(new Uint8Array(18)),
    n => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[n % 64]).join('')
}

export default function CreateTechnician({ back }) {
  const { submit, error, created, busy } = useAccount()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const locked = busy || Boolean(created)
  return <form className="new-tech" onSubmit={submit} aria-busy={busy}>
    <button type="button" className="roster-back" onClick={back} disabled={busy}>← &nbsp;Quay lại danh sách kỹ thuật viên</button>
    <h1>Tạo tài khoản kỹ thuật viên mới</h1>
    <p>Cấp tài khoản và phân quyền cho nhân sự kỹ thuật mới</p>
    <div className="account-grid">
      <div>
        <section>
          <h2>1. Thông tin cá nhân</h2>
          <div className="account-fields personal-info">
            <label>Họ và tên<input name="displayName" autoComplete="off" required maxLength={100}
              readOnly={locked} placeholder="Nhập họ và tên" /></label>
            <label>Email<input name="email" type="email" autoComplete="off" required value={email}
              onChange={e => setEmail(e.target.value)} readOnly={locked} placeholder="Nhập email" /></label>
          </div>
        </section>
        <section>
          <h2>2. Thông tin công tác &amp; Phân quyền</h2>
          <div className="account-fields">
            <div>Mã nhân viên (Hệ thống tự sinh)<div className="fixed-value">{created || 'Tự động khi tạo tài khoản'}<Icon name="lock" /></div></div>
            <div>Vai trò hệ thống<div className="fixed-value"><b>KỸ THUẬT VIÊN (TECHNICIAN)</b><Icon name="lock" /></div></div>
          </div>
          <p className="role-note">Quyền truy cập chỉ áp dụng cho ứng dụng kỹ thuật viên trên Android.</p>
          <div className="active-account">Kích hoạt tài khoản ngay sau khi tạo <span aria-hidden="true" /></div>
        </section>
        <section>
          <h2>3. Bảo mật &amp; Thông tin đăng nhập</h2>
          <div className="account-fields">
            <label>Tên đăng nhập (Email)<input value={email} readOnly placeholder="Email của kỹ thuật viên" /></label>
            <div>
              <button className="generate" type="button" disabled={locked} onClick={() => {
                setPassword(generatePassword())
                setVisible(true)
              }}>⟳ &nbsp;Tạo mật khẩu ngẫu nhiên</button>
              <label htmlFor="tech-password">Mật khẩu khởi tạo</label>
              <div className="tech-secret">
                <input id="tech-password" name="password" autoComplete="new-password" required minLength={8}
                  maxLength={128} type={visible ? 'text' : 'password'} value={password} readOnly={locked}
                  placeholder="Ít nhất 8 ký tự" onChange={e => setPassword(e.target.value)} />
                <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                  <Icon name="eye" crossed={visible} />
                </button>
              </div>
            </div>
          </div>
          <p>Chia sẻ email và mật khẩu trực tiếp với kỹ thuật viên qua kênh riêng tư.</p>
        </section>
      </div>
      <div>
        <section>
          <h2>Quy trình &amp; Quyền hạn (TECHNICIAN)</h2>
          <b>VAI TRÒ: TECHNICIAN</b>
          <ul>
            <li>Xem danh sách phiếu được giao trong ca</li>
            <li>Check-in tại trạm trong bán kính ≤ {GEOFENCE_RADIUS_M} m</li>
            <li>Chụp ảnh TRƯỚC/SAU bằng camera trong ứng dụng</li>
            <li>Gửi báo cáo nghiệm thu và chữ ký điện tử</li>
            <li>Hoạt động ngoại tuyến và đồng bộ khi có mạng</li>
            <li>Tự động ghi nhận GPS khi trong ca trực</li>
          </ul>
        </section>
        <section>
          <h2>Hướng dẫn nhân viên mới</h2>
          <ol>
            <li>Nhận email và mật khẩu đăng nhập từ điều phối viên qua kênh riêng tư.</li>
            <li>Tải và cài đặt ứng dụng TrạmLink trên Android.</li>
            <li>Đăng nhập lần đầu tiên khi thiết bị có kết nối mạng để đồng bộ.</li>
            <li>Giữ bí mật mật khẩu, không chia sẻ tài khoản với người khác.</li>
          </ol>
        </section>
      </div>
    </div>
    <footer>
      {error ? <span role="alert">{error}</span> : created
        ? <span role="status">Đã tạo tài khoản. Hãy lưu mật khẩu trước khi rời trang.</span>
        : <span>Mật khẩu chỉ hiển thị trên trang này. Hệ thống không tự gửi email hoặc SMS.</span>}
      {!created && <button type="button" onClick={back} disabled={busy}>Hủy</button>}
      {created ? <button type="button" className="primary" onClick={back}>Hoàn tất</button>
        : <button className="primary" disabled={busy}>{busy ? 'Đang tạo…' : 'Tạo tài khoản & Cấp quyền'}</button>}
    </footer>
  </form>
}
