import { useEffect, useState } from 'react'
import { watchEvents, watchTechnician, watchTicket, watchTickets } from '../services/ticketReadService'

export function useSubscription(watch, id) {
  const [result, setResult] = useState({})
  useEffect(() => {
    if (!id) return
    return watch(id, data => setResult({ id, data }), error => setResult({ id, error }))
  }, [watch, id])
  return result.id === id ? result : {}
}

export function useTickets() {
  return useSubscription(watchTickets, 'tickets')
}

export function useTicketDetail(id) {
  const { data: ticket, error } = useSubscription(watchTicket, id)
  const events = useSubscription(watchEvents, ticket && id)
  const technician = useSubscription(watchTechnician, ticket?.assignedTo)
  return { ticket, error, events, technician }
}
