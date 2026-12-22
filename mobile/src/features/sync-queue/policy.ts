export type Failure = { code?: string; status?: number; retryAfter?: string | null };

export const nextTaskSql = `SELECT * FROM sync_queue q WHERE uid=? AND status IN ('PENDING','FAILED_RETRYABLE')
  AND NOT EXISTS (SELECT 1 FROM sync_queue p WHERE p.uid=q.uid AND p.ticketId=q.ticketId
    AND p.seq<q.seq AND p.status!='DONE') ORDER BY nextRetryAt, seq LIMIT 1`;

export function retryDelay(error: Failure, attempts: number, max: number, delays: number[], now: number) {
  const { code, status, retryAfter } = error;
  if (attempts >= max || !(status === 429 || (status ?? 0) >= 500 ||
    ['PHOTO_NOT_FOUND', 'NETWORK', 'auth/network-request-failed', 'storage/retry-limit-exceeded'].includes(code ?? ''))) return null;
  const base = delays[Math.min(attempts - 1, delays.length - 1)];
  const jitter = Math.round(base * 1000 * (0.8 + Math.random() * 0.4));
  if (status !== 429 || !retryAfter) return jitter;
  const minimum = /^\d+$/.test(retryAfter) ? Number(retryAfter) * 1000 : Date.parse(retryAfter) - now;
  return Number.isFinite(minimum) ? Math.max(jitter, minimum) : jitter;
}

export function canWork(status: string, checked: boolean, submitted: boolean, failed: boolean) {
  return !failed && !submitted && (status === 'IN_PROGRESS' || status === 'REJECTED' ||
    (status === 'ASSIGNED' && checked));
}
