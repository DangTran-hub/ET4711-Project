import { post } from '../../../lib/apiClient'

export function archiveTicket(id) {
  return post('/tickets/' + encodeURIComponent(id) + '/archive', { confirmTicketId: id })
}

export function assignTicket(id, technicianUid) {
  return post('/tickets/' + encodeURIComponent(id) + '/assign', { technicianUid })
}

export async function createTicket(ticket) {
  const result = await post('/tickets', ticket)
  if (!result?.ticketId || result.status !== 'OPEN' || !result.slaDeadline) {
    throw new Error('Invalid ticket creation response')
  }
  return result
}
