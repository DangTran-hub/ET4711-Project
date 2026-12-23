import { useEffect, useState } from 'react'
import { loadPhoto, loadReport } from '../services/reportService'

export function useReport(ticketId, reportId, includeSignature = false) {
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState({})
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const urls = []
    async function read() {
      const report = await loadReport(ticketId, reportId)
      if (signal.aborted) return
      setResult({ attempt, report })
      const files = [...(report?.photos ?? [])]
      if (includeSignature && report?.onsiteSignature) {
        files.push({ ...report.onsiteSignature, photoId: 'signature' })
      }
      await Promise.all(files.map(async ({ photoId }) => {
        let url = null
        try {
          const blob = await loadPhoto(reportId, photoId, signal)
          if (signal.aborted) return
          const image = new Image()
          image.src = URL.createObjectURL(blob)
          urls.push(image.src)
          await image.decode()
          url = image.src
        } catch {
          url = null
        }
        if (signal.aborted) return
        setResult(prev => ({ ...prev, images: { ...prev.images, [photoId]: url } }))
      }))
    }
    read().catch(() => { if (!signal.aborted) setResult({ attempt, error: true }) })
    return () => {
      controller.abort()
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [ticketId, reportId, attempt, includeSignature])
  return { ...(attempt === result.attempt ? result : {}), retry: () => retry(n => n + 1) }
}
