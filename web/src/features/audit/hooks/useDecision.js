import { useState } from 'react'
import { decideReport } from '../services/reportService'

export default function useDecision(id) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function submit(reason) {
    if (busy || result || (reason != null && !reason.trim())) return
    setBusy(true)
    setError('')
    try {
      setResult(await decideReport(id, reason?.trim()))
    } catch (e) {
      setError(e.status === 409 ? 'Phiếu đã thay đổi. Vui lòng mở lại phiếu.'
        : e.status === 403 ? 'Bạn không có quyền nghiệm thu.'
        : 'Không thể xác nhận kết quả. Kiểm tra kết nối và thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, result, submit }
}
