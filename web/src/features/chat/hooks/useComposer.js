import { useState } from 'react'
import { sendMessage } from '../services/chatService'

export default function useComposer(id) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (busy || !text.trim()) return
    setBusy(true)
    setError('')
    try {
      await sendMessage(id, text.trim())
      setText('')
    } catch (err) {
      setError(err.code === 'permission-denied' ? 'Bạn không có quyền gửi tin nhắn cho kỹ thuật viên này.' : 'Không gửi được. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return { text, setText, busy, error, submit }
}
