import { useState } from 'react'
import { post, postRegistration } from '../../../lib/apiClient'

const errors = {
  INVALID_INVITATION: 'Mã mời không hợp lệ hoặc đã hết hạn.',
  INVALID_BODY: 'Kiểm tra lại họ tên, email và mật khẩu.',
  EMAIL_IN_USE: 'Email này đã được sử dụng.',
  ACCOUNT_INACTIVE: 'Tài khoản điều phối viên không hoạt động.',
  FORBIDDEN_ROLE: 'Chỉ điều phối viên được phép tạo tài khoản.',
}

export default function useAccount(onRegistered) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)

  async function submit(event) {
    event.preventDefault()
    if (busy || created) return
    const { confirmPassword, ...body } = Object.fromEntries(new FormData(event.currentTarget))
    if (onRegistered && body.password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }
    setError('')
    setBusy(true)
    try {
      if (onRegistered) {
        await postRegistration(body)
        onRegistered(true)
      } else {
        const { uid } = await post('/technicians', body)
        setCreated(uid)
      }
    } catch (err) {
      setError(errors[err.code] ?? 'Không thể tạo tài khoản. Vui lòng kiểm tra kết nối và thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return { submit, busy, error, created }
}
