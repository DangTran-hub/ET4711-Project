import { useEffect, useState } from 'react'
import { loadPhoto, loadReport } from '../services/reportService'

export function useReport(ticketId, reportId) {
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState({})
  useEffect(() => {
    let active = true
    const urls = []
    async function read() {
      const report = await loadReport(ticketId, reportId)
      if (!active) return
      setResult({ attempt, report })
      for (const photo of report?.photos ?? []) {
        let blob
        try {
          blob = await loadPhoto(photo.storagePath)
        } catch {
          blob = null
        }
        if (!active) return
        const url = blob && URL.createObjectURL(blob)
        if (url) urls.push(url)
        setResult(prev => ({ ...prev, images: { ...prev.images, [photo.photoId]: url } }))
      }
    }
    read().catch(() => { if (active) setResult({ attempt, error: true }) })
    return () => {
      active = false
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [ticketId, reportId, attempt])
  return { ...(attempt === result.attempt ? result : {}), retry: () => retry(n => n + 1) }
}
