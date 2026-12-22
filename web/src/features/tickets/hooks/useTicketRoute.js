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

function currentRoute() {
  const path = window.location.pathname
  return { ticketId: currentTicket(), dispatching: path === '/giao-viec', editing: path === '/tao-phieu' }
}

export default function useTicketRoute() {
  const [route, setRoute] = useState(currentRoute)
  useEffect(() => {
    function sync() { setRoute(currentRoute()) }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  function navigate(path, assign = false) {
    if (route.editing) window.history.replaceState(null, '', path)
    else window.history.pushState(null, '', path)
    setRoute({ ...currentRoute(), assign })
    window.scrollTo(0, 0)
  }
  return {
    ...route,
    openTicket: id => navigate(id ? '/phieu-su-co/' + encodeURIComponent(id) : '/', !!id && route.dispatching),
    openDispatch: () => navigate('/giao-viec'),
    openCreate: () => navigate('/tao-phieu'),
  }
}
