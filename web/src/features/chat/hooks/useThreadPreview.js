import { useEffect, useRef, useState } from 'react'
import { useSubscription } from '../../tickets/hooks/useTickets'
import { watchLatest } from '../services/chatService'

export default function useThreadPreview(technicianUid) {
  const row = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(row.current)
    return () => observer.disconnect()
  }, [])
  const preview = useSubscription(watchLatest, visible && technicianUid)
  return { row, ...preview }
}
