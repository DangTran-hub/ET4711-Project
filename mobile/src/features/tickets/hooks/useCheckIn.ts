import { router } from 'expo-router';
import { useState } from 'react';
import { useSitePosition } from '@/hooks/useSitePosition';
import { offline, retryPhoto, start, type state, type Work } from '@/features/sync-queue';
import type { Point } from '@/utils/haversine';

export function useCheckIn(work: Work & { location: Point }, queue: ReturnType<typeof state>) {
  const gps = useSitePosition(work.location);
  const [error, setError] = useState('');
  const { fix, inside, accurate } = gps;
  const enabled = inside && accurate && (queue.working || (work.status === 'ASSIGNED' &&
    ((!queue.submitted && !queue.failed) || (queue.retry && !offline))));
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
  function retryUpload() {
    try { setError(''); retryPhoto(work); }
    catch { setError('Không thể gửi lại ảnh. Vui lòng thử lại.'); }
  }
  return { ...gps, enabled, proceed, retryUpload, saveError: error };
}
