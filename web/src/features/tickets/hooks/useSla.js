import { useEffect, useState } from 'react'

export default function useSla(ticket) {
  const [now, setNow] = useState(Date.now)
  const closed = ['APPROVED', 'PENDING_REVIEW', 'ARCHIVED'].includes(ticket.status)
  useEffect(() => {
    if (closed) return
    const timer = setInterval(() => setNow(Date.now()), 10000)
    return () => clearInterval(timer)
  }, [closed])

  if (closed) return ticket.slaDeadline.toDate().toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
  const remaining = ticket.slaDeadline.toMillis() - now
  const minutes = Math.ceil(Math.abs(remaining) / 60000)
  return (remaining >= 0 ? 'còn ' : 'quá hạn ') + minutes + ' phút'
}
