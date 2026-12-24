export function formatDuration(seconds) {
  if (seconds >= 86400) return Math.floor(seconds / 86400) + ' ngày'
  if (seconds >= 3600) return Math.floor(seconds / 3600) + ' giờ'
  if (seconds >= 60) return Math.floor(seconds / 60) + ' phút'
  return Math.floor(seconds) + ' giây'
}

export function formatTimeAgo(timestampMs, nowMs) {
  const seconds = (nowMs - timestampMs) / 1000
  return seconds < 1 ? 'Vừa xong' : formatDuration(seconds) + ' trước'
}
