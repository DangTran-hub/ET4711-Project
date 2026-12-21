import { useState } from 'react'
import { DEFAULT_SITE, SLA_DEFAULT_MINUTES } from '../config'
import { createTicket } from '../services/ticketApi'

function errorText(error) {
  if (error.code === 'INVALID_BODY') return 'Vui lòng kiểm tra thông tin phiếu.'
  if (error.status === 403) return 'Tài khoản không có quyền tạo phiếu.'
  if (error.status === 401 || error.code === 'UNAUTHENTICATED') return 'Vui lòng đăng nhập lại.'
  return 'Chưa thể xác nhận tạo phiếu. Vui lòng kiểm tra kết nối.'
}

export default function useCreateTicket(onCreated) {
  const [location, setLocation] = useState(DEFAULT_SITE.location)
  const [slaMinutes, setSlaMinutes] = useState(SLA_DEFAULT_MINUTES)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const deviceName = data.get('deviceName').trim()
    const details = data.get('description').trim()
    if (!deviceName || !details) {
      setError('Vui lòng nhập thiết bị và mô tả chi tiết.')
      return
    }

    setSaving(true)
    setError('')
    try {
      // The API stores the fault category as part of the description.
      const description = [data.get('category'), details].filter(Boolean).join(': ')
      const result = await createTicket({
        siteName: data.get('siteName').trim() || null,
        deviceName, description, location, slaMinutes: Number(slaMinutes),
      })
      onCreated(result.ticketId)
    } catch (error) {
      setError(errorText(error))
      setSaving(false)
    }
  }

  return { location, setLocation, slaMinutes, setSlaMinutes, saving, error, submit }
}
