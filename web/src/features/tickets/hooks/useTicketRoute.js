import { useEffect, useState } from 'react'

function currentTicket() {
  const segment = window.location.pathname.match(/^\/phieu-su-co\/([^/]+)\/?$/)?.[1]
  if (!segment) return null
  try {
    const id = decodeURIComponent(segment)
    return id.includes('/') ? null : id
  } catch {
    return null
  }
}

export default function useTicketRoute() {
  const [ticketId, setTicketId] = useState(currentTicket)
  useEffect(() => {
    function sync() { setTicketId(currentTicket()) }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  function openTicket(id) {
    window.history.pushState(null, '', id ? '/phieu-su-co/' + encodeURIComponent(id) : '/')
    setTicketId(id)
    window.scrollTo(0, 0)
  }
  return { ticketId, openTicket }
}
