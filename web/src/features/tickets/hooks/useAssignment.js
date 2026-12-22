import { useState } from 'react'
import { assignTicket } from '../services/ticketApi'
import { refreshTicket } from '../services/ticketReadService'
import { signalLost } from '../dispatch'

export default function useAssignment(id, initiallyOpen = false) {
  const [open, setOpen] = useState(initiallyOpen)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function submit(person) {
    if (!person || busy) return
    if (signalLost(person.updatedAt, Date.now()) &&
      !window.confirm(person.name + ' đã mất tín hiệu. Bạn vẫn muốn giao việc?')) return
    setBusy(true)
    setError('')
    try {
      const result = await assignTicket(id, person.id)
      setNotice(result.notificationSent === false
        ? 'Đã giao việc nhưng không gửi được thông báo FCM. Vui lòng liên hệ kỹ thuật viên.'
        : 'Đã giao việc cho ' + person.name + '.')
      setOpen(false)
    } catch (err) {
      if (err.status === 409 || err.status === 404) {
        setOpen(false)
        setNotice('Phiếu không còn khả dụng để giao việc.')
        try {
          await refreshTicket(id)
        } catch {
          setNotice('Không thể cập nhật phiếu. Vui lòng kiểm tra kết nối.')
        }
      } else if (['TECHNICIAN_NOT_ON_DUTY', 'TECHNICIAN_INACTIVE'].includes(err.code)) {
        setError('Kỹ thuật viên không còn nhận việc. Vui lòng chọn người khác.')
      } else {
        setError('Không giao được việc. Vui lòng kiểm tra kết nối và thử lại.')
      }
    } finally {
      setBusy(false)
    }
  }

  function show() {
    setError('')
    setNotice('')
    setOpen(true)
  }

  return { open, busy, notice, error, show, close: () => setOpen(false), submit }
}
