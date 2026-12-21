import { post } from '../../../lib/apiClient'

export async function createTicket(ticket) {
  const result = await post('/tickets', ticket)
  if (!result?.ticketId || result.status !== 'OPEN' || !result.slaDeadline) {
    throw new Error('Invalid ticket creation response')
  }
  return result
}
