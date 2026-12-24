import { useEffect, useState } from 'react'

function currentTicket(segment) {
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
  const review = path.match(/^\/nghiem-thu-hien-truong(?:\/([^/]+))?\/?$/)
  return { ticketId: currentTicket(path.match(/^\/phieu-su-co\/([^/]+)\/?$/)?.[1]),
    reviewing: !!review, reviewId: currentTicket(review?.[1]),
    chatting: path === '/tro-chuyen',
    account: /^\/tai-khoan\/?$/.test(path),
    creatingTechnician: /^\/ky-thuat-vien\/tao-tai-khoan\/?$/.test(path),
    technicians: /^\/ky-thuat-vien(?:\/tao-tai-khoan)?\/?$/.test(path), dispatching: path === '/giao-viec', editing: path === '/tao-phieu' }
}

function reviewPath(id) {
  return '/nghiem-thu-hien-truong' + (id ? '/' + encodeURIComponent(id) : '')
}

export default function useTicketRoute(firstPendingId) {
  const [route, setRoute] = useState(currentRoute)
  useEffect(() => {
    function sync() { setRoute(currentRoute()) }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  // Pin the first arrival when the dispatcher opened an empty queue.
  useEffect(() => {
    if (!route.reviewing || route.reviewId || !firstPendingId) return
    window.history.replaceState(null, '', reviewPath(firstPendingId))
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, [route.reviewing, route.reviewId, firstPendingId])

  function navigate(path, assign = false) {
    if (route.editing) window.history.replaceState(null, '', path)
    else window.history.pushState(null, '', path)
    setRoute({ ...currentRoute(), assign })
    window.scrollTo(0, 0)
  }
  return {
    ...route,
    openTicket: id => navigate(id ? '/phieu-su-co/' + encodeURIComponent(id) : '/', !!id && route.dispatching),
    openAccount: () => navigate('/tai-khoan'),
    addTechnician: () => navigate('/ky-thuat-vien/tao-tai-khoan'),
    openTechnicians: () => navigate('/ky-thuat-vien'),
    openDispatch: () => navigate('/giao-viec'),
    openReview: id => navigate(reviewPath(id)),
    openCreate: () => navigate('/tao-phieu'),
  }
}
