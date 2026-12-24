import TicketActivity from './components/TicketActivity'
import './profile.css'

const permissions = [
  'Tạo phiếu sự cố và chọn vị trí trên bản đồ',
  'Phân công kỹ thuật viên đang trực',
  'Duyệt hoặc yêu cầu làm lại báo cáo nghiệm thu',
  'Xem vị trí và trạng thái của kỹ thuật viên',
  'Lưu trữ phiếu sự cố chưa phân công',
]

export default function ProfilePage({ profile, tickets, logout }) {
  const { displayName, email, createdAt, isActive, uid } = profile
  const initials = displayName.trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase()
  const joined = createdAt?.toDate().toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })

  return (
    <div className="profile">
      <div className="profile-heading">
        <div>
          <h1>Hồ sơ cá nhân</h1>
          Thông tin cá nhân, hoạt động điều phối và quyền truy cập
        </div>
        <span className="profile-status">Đã đăng nhập</span>
      </div>
      <section className="profile-identity">
        <div className="profile-avatar" aria-hidden="true">{initials}</div>
        <div>
          <h2>{displayName}</h2>
          <span>ĐIỀU PHỐI VIÊN (DISPATCHER)</span>
          <small>{email}</small>
        </div>
        {joined && <div className="profile-joined"><small>Ngày tham gia</small>{joined}</div>}
      </section>
      <div className="profile-column">
        <section>
          <h2>Thông tin cơ bản</h2>
          <dl>
            <div><dt>Họ và tên</dt><dd>{displayName}</dd></div>
            <div><dt>Vai trò</dt><dd>Điều phối viên</dd></div>
            <div><dt>Email công việc</dt><dd>{email}</dd></div>
            <div><dt>Trạng thái tài khoản</dt><dd className={isActive ? 'profile-status' : undefined}>{isActive ? 'Đang hoạt động' : 'Đã vô hiệu hóa'}</dd></div>
            <div><dt>Mã tài khoản</dt><dd>{uid}</dd></div>
          </dl>
        </section>
        <section>
          <h2>Phiên đăng nhập</h2>
          <div className="profile-session">
            <div>Đăng xuất tài khoản<small>Kết thúc phiên làm việc trên trình duyệt này</small></div>
            <button onClick={logout}>Đăng xuất</button>
          </div>
        </section>
      </div>
      <div className="profile-column">
        <TicketActivity tickets={tickets} uid={uid} />
        <section>
          <h2>Phân quyền hệ thống (Permissions)</h2>
          <ul>{permissions.map(text => <li key={text}>{text}</li>)}</ul>
        </section>
      </div>
    </div>
  )
}
