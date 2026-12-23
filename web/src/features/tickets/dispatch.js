import { LOCATION_STALE_AFTER_S } from './config.js'

export function isUnassigned(ticket) {
  return ticket?.status === 'OPEN' && ticket.assignedTo === null && ticket.assignedAt === null
}

export function matchesQueue(ticket, filter, dispatching) {
  if (dispatching) return isUnassigned(ticket)
  return filter === 'ALL' ? ticket.status !== 'ARCHIVED' : ticket.status === filter
}

export function distanceMeters(a, b) {
  if (!a || !b) return null
  const rad = Math.PI / 180
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, h)))
}

export function signalLost(updatedAt, now) {
  return !updatedAt || now - updatedAt.toMillis() > LOCATION_STALE_AFTER_S * 1000
}

export function tasksByTechnician(workload) {
  const tasks = new Map()
  for (const ticket of workload) {
    if (!tasks.has(ticket.assignedTo)) tasks.set(ticket.assignedTo, [])
    tasks.get(ticket.assignedTo).push(ticket)
  }
  return tasks
}

export function buildRoster(site, duty, profiles, workload) {
  const names = new Map(profiles.filter(p => p.isActive).map(p => [p.id, p.displayName]))
  const tasks = tasksByTechnician(workload)
  return duty.filter(row => names.has(row.id)).map(row => {
    const tickets = tasks.get(row.id) ?? []
    const meters = distanceMeters(site, row.location)
    return {
      ...row, name: names.get(row.id), tickets, jobs: tickets.length, meters,
      distance: meters == null ? '—' : meters < 1000 ? Math.round(meters) + ' m' : (meters / 1000).toFixed(1) + ' km',
    }
  }).sort((a, b) => (a.meters ?? Infinity) - (b.meters ?? Infinity))
}

export function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replace(',', '.')
}

export function filterRoster(rows, search) {
  const term = normalize(search.trim())
  return rows.filter(row => normalize(row.name + ' ' + row.distance).includes(term))
}
