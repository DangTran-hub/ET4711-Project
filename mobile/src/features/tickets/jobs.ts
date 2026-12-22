import type { Point } from '@/utils/haversine';

export const statuses = {
  ASSIGNED: 'Đã giao',
  IN_PROGRESS: 'Đang xử lý',
  REJECTED: 'Cần làm lại',
  PENDING_REVIEW: 'Chờ duyệt',
};

export type Status = keyof typeof statuses;
export type Job = {
  id: string;
  deviceName: string;
  siteName: string | null;
  description: string;
  location: Point;
  status: Status;
  assignedAt: number;
  createdAt: number;
  slaMinutes: number;
  currentReportId: string | null;
  slaDeadline: number;
  rejectReason?: string;
};

export function countdown(milliseconds: number) {
  if (milliseconds <= 0) return 'Quá hạn';
  const seconds = Math.ceil(milliseconds / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}
