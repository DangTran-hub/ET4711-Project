export function notificationTicket(data: Record<string, unknown> | null | undefined) {
  if (data?.type !== 'TICKET_ASSIGNED' && data?.type !== 'TICKET_REJECTED') return;
  const id = data.ticketId;
  if (typeof id === 'string' && id.trim() && !id.includes('/')) return id;
}
