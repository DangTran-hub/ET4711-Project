export function ticketActivity(tickets, uid) {
  const own = tickets.filter(ticket => ticket.createdBy === uid)
  return {
    created: own.length,
    assigned: own.filter(ticket => ticket.assignedTo).length,
    pending: own.filter(ticket => ticket.status === 'PENDING_REVIEW').length,
    approved: own.filter(ticket => ticket.status === 'APPROVED').length,
  }
}
