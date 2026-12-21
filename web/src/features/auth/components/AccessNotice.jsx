import Icon from './Icon'

export default function AccessNotice({ status }) {
  if (!['IDLE', 'FORBIDDEN_ROLE', 'ACCOUNT_INACTIVE'].includes(status)) return null

  return (
    <section className="login-card access-notice" role={status === 'IDLE' ? undefined : 'alert'}>
      <h2><Icon name="shield" />Truy cập bị từ chối</h2>
      {status !== 'ACCOUNT_INACTIVE' && (
        <p className="role-warning"><Icon name="warning" />Chỉ tài khoản Điều phối viên được phép truy cập</p>
      )}
      {status !== 'FORBIDDEN_ROLE' && (
        <p className="active-warning"><Icon name="warning" />Tài khoản chưa được kích hoạt</p>
      )}
    </section>
  )
}
