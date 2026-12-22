// docs/01-overview.md
export const SLA_DEFAULT_MINUTES = 120
export const SLA_MIN_MINUTES = 15
export const SLA_MAX_MINUTES = 1440
export const GEOFENCE_RADIUS_M = 100
export const LOCATION_STALE_AFTER_S = 120

export const STATUS_LABELS = {
  OPEN: 'Mới tạo',
  ASSIGNED: 'Đã giao',
  IN_PROGRESS: 'Đang xử lý',
  REJECTED: 'Cần làm lại',
  PENDING_REVIEW: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  ARCHIVED: 'Đã lưu trữ',
}

export const DEFAULT_SITE = {
  siteName: 'CG-087 - Cầu Giấy',
  location: { lat: 21.030915, lng: 105.790214 },
}
