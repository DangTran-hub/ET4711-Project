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
  const [suggestedName, setSuggestedName] = useState(DEFAULT_SITE.siteName)
  const [customName, setCustomName] = useState('')
  const [slaMinutes, setSlaMinutes] = useState(SLA_DEFAULT_MINUTES)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function selectPlace({ title, location }) {
    setSuggestedName(title)
    setLocation(location)
  }

  function changeSiteName(value) {
    if (value === DEFAULT_SITE.siteName) {
      selectPlace({ title: value, location: DEFAULT_SITE.location })
      setCustomName('')
    } else {
      setCustomName(value)
      setSuggestedName('')
    }
  }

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

  return {
    location, setLocation, selectPlace, siteName: customName || suggestedName, changeSiteName,
    slaMinutes, setSlaMinutes, saving, error, submit,
  }
}
