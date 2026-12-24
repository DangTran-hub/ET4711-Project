// Display only. Routing and API calls must use the original case-sensitive ID.
export function formatTicketCode(id) {
  const code = id.length > 8 ? id.slice(0, 4) + id.slice(-4) : id
  const suffix = code.length > 4 ? '-' + code.slice(4) : ''
  return 'SC-' + (code.slice(0, 4) + suffix).toUpperCase()
}
