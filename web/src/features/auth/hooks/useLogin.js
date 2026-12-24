import { useState } from 'react'

function loginError(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Email hoặc mật khẩu không đúng.'
    case 'auth/too-many-requests':
      return 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.'
    default:
      return 'Không thể đăng nhập. Vui lòng kiểm tra kết nối và thử lại.'
  }
}

export default function useLogin() {
  const [status, setStatus] = useState('IDLE')
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setStatus('LOADING')
    setError('')
    try {
      const { signInDispatcher } = await import('../services/authService')
      const result = await signInDispatcher(data.get('email').trim(), data.get('password'))
      setProfile(result.profile)
      setStatus(result.status)
    } catch (err) {
      if (err.code === 'auth/user-disabled') {
        setStatus('ACCOUNT_INACTIVE')
      } else {
        setError(loginError(err.code))
        setStatus('ERROR')
      }
    }
  }

  async function logout() {
    const service = await import('../services/authService')
    await service.signOutDispatcher()
    setProfile(null)
    setStatus('IDLE')
  }

  return { profile, status, error, submit, logout }
}
