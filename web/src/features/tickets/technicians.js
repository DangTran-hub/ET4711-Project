import { normalize, signalLost, tasksByTechnician } from './dispatch.js'

export function buildDirectory(locations, profiles, workload) {
  const byId = new Map(locations.map(row => [row.id, row]))
  const tasks = tasksByTechnician(workload)
  return profiles.map(({ id, displayName, isActive }) => ({
    isOnDuty: false, ...byId.get(id), id, name: displayName, isActive, tickets: tasks.get(id) ?? [],
  }))
}

export function technicianView(rows, now, filter, search) {
  const term = normalize(search.trim())
  const counts = { ALL: rows.length, ONLINE: 0, LOST: 0, FREE: 0, BUSY: 0, OFFLINE: 0 }
  const visible = []
  for (const row of rows) {
    const offline = !row.isActive || !row.isOnDuty
    const lost = !offline && signalLost(row.updatedAt, now)
    const signal = offline ? 'OFFLINE' : lost ? 'LOST' : 'ONLINE'
    const work = offline ? null : row.tickets.length ? 'BUSY' : 'FREE'
    counts[signal]++
    if (work) counts[work]++
    if (filter !== 'ALL' && filter !== signal && filter !== work) continue
    if (term && ![row.name, row.id, ...row.tickets.map(ticket => ticket.siteName)]
      .some(value => value && normalize(value).includes(term))) continue
    visible.push({ ...row, lost, offline })
  }
  return { counts, visible }
}
