import { router } from 'expo-router';
import { useState } from 'react';
import { GEOFENCE_RADIUS_M, GPS_MAX_ACCURACY_M } from '@/config/constants';
import { usePosition } from '@/hooks/usePosition';
import { offline, start, type state, type Work } from '@/features/sync-queue';
import { haversine, type Point } from '@/utils/haversine';

export function useCheckIn(work: Work & { location: Point }, queue: ReturnType<typeof state>) {
  const gps = usePosition();
  const [error, setError] = useState('');
  const { fix } = gps;
  const distance = fix && haversine(fix.location, work.location);
  const inside = distance != null && distance <= GEOFENCE_RADIUS_M;
  const accurate = !!fix && fix.accuracy <= GPS_MAX_ACCURACY_M;
  const enabled = queue.working || (work.status === 'ASSIGNED' && inside && accurate &&
    (!queue.failed || (queue.retry && !offline)));
  function proceed() {
    if (!enabled) return;
    try {
      if (!queue.working && fix) {
        const { location, accuracy, mockLocationDetected } = fix;
        start(work, { location, accuracy, mockLocationDetected, capturedAt: new Date().toISOString() });
      }
      router.setParams({ camera: '1' });
    } catch { setError('Không thể lưu xác nhận. Vui lòng thử lại.'); }
  }
  return { ...gps, distance, inside, accurate, enabled, proceed, saveError: error };
}
