import Icon from './Icon'

const messages = {
  FORBIDDEN_ROLE: 'Chỉ tài khoản điều phối viên được phép truy cập.',
  ACCOUNT_INACTIVE: 'Tài khoản chưa được kích hoạt.',
}

export default function AccessNotice({ status, error }) {
  const message = messages[status] || error
  if (!message) return null

  return (
    <p className="access-notice" role="alert">
      <Icon name="warning" />{message}
    </p>
  )
}
