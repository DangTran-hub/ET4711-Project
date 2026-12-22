const { ApiError } = require('../../apiError')

// docs/01-overview.md
const SLA_MIN_MINUTES = 15
const SLA_MAX_MINUTES = 1440

function invalid() {
  throw new ApiError(400, 'INVALID_BODY', 'Invalid ticket data.')
}

function requiredText(value) {
  if (typeof value !== 'string' || !value.trim()) invalid()
  return value.trim()
}

function documentId(value, limit = 1500) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit ||
      Buffer.byteLength(value) > 1500 || /\/|^\.{1,2}$|^__.*__$/.test(value)) invalid()
  return value
}

function parseTicket(body) {
  const { deviceName, description, siteName, location, slaMinutes } = body || {}
  const { lat, lng } = location || {}
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 ||
      !Number.isFinite(lng) || Math.abs(lng) > 180 ||
      !Number.isInteger(slaMinutes) || slaMinutes < SLA_MIN_MINUTES ||
      slaMinutes > SLA_MAX_MINUTES) invalid()
  if (siteName != null && typeof siteName !== 'string') invalid()
  return {
    deviceName: requiredText(deviceName),
    description: requiredText(description),
    siteName: siteName?.trim() || null,
    location: { lat, lng },
    slaMinutes,
  }
}

function assertArchivable(ticket) {
  assertAssignable(ticket)
  if (ticket.assignedTo !== null || ticket.assignedAt !== null) {
    throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Ticket is not unassigned.',
      { currentStatus: ticket.status })
  }
}

function assertAssignable(ticket) {
  if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Ticket not found.')
  if (ticket.status !== 'OPEN' || ticket.assignedTo != null) {
    throw new ApiError(409, 'INVALID_STATE_TRANSITION', 'Ticket is no longer open.',
      { currentStatus: ticket.status })
  }
}

module.exports = { parseTicket, documentId, assertAssignable, assertArchivable }
