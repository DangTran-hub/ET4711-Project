import type { Job } from './jobs';

export type Approval = { ticketId: string; deviceName: string; siteName: string | null };

export function removedTickets(previous: Job[], current: Job[]) {
  const active = new Set(current.map(job => job.id));
  return previous.filter(job => !active.has(job.id)).map(job => job.id);
}

export function confirmedApproval(uid: string, ticketId: string,
  data?: { assignedTo?: string; status?: string; deviceName?: string; siteName?: string | null }): Approval | null {
  if (data?.assignedTo !== uid || data.status !== 'APPROVED' || !data.deviceName) return null;
  return { ticketId, deviceName: data.deviceName, siteName: data.siteName ?? null };
}
