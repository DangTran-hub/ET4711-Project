import { useState } from 'react'
import { archiveTicket } from '../services/ticketApi'

export default function useArchive(id) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function confirm() {
    if (busy || !window.confirm('Lưu trữ phiếu #' + id + '? Lịch sử được giữ lại. Bạn sẽ không thể khôi phục hoặc giao phiếu này.')) return
    setBusy(true)
    setError('')
    try {
      await archiveTicket(id)
      // Keep actions disabled until the live ticket subscription reflects the archive.
    } catch (err) {
      if (err.status === 409 || err.status === 404) {
        setError('Phiếu đã thay đổi hoặc không còn tồn tại. Không thể lưu trữ.')
      } else if (err.status === 403) {
        setError('Bạn không có quyền lưu trữ phiếu.')
      } else {
        setError('Chưa thể xác nhận lưu trữ. Vui lòng kiểm tra kết nối.')
      }
      setBusy(false)
    }
  }

  return { busy, error, confirm }
}
