import { useCallback, useRef, useState } from 'react';
import type { View } from 'react-native';
import { router } from 'expo-router';
import { PHOTO_MAX_PER_PHASE, PHOTO_MIN_PER_PHASE } from '@/config/constants';
import { useSitePosition } from '@/hooks/useSitePosition';
import type { Point } from '@/utils/haversine';
import { submit, type Phase, type Work, type state } from '@/features/sync-queue';
import { CameraView, persist, shoot, useCameraPermissions, type Shot } from '../services/camera';

export function useCapture(work: Work & { location: Point }, queue: ReturnType<typeof state>) {
  const gps = useSitePosition(work.location);
  const camera = useRef<CameraView>(null);
  const surface = useRef<React.ComponentRef<typeof View>>(null);
  const cameraRef = useCallback((node: CameraView | null) => { camera.current = node; }, []);
  const surfaceRef = useCallback((node: React.ComponentRef<typeof View> | null) => { surface.current = node; }, []);
  const lock = useRef(false);
  const [permission, ask] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>(() =>
    queue.photos.some(p => p.photo.phase === 'BEFORE') &&
    !queue.photos.some(p => p.photo.phase === 'AFTER') ? 'AFTER' : 'BEFORE');
  const [flash, setFlash] = useState<'auto' | 'off' | 'on'>('auto');
  const [front, setFront] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shot, setShot] = useState<Shot>();
  const [error, setError] = useState('');
  const [review, setReview] = useState(false);
  const [note, setNote] = useState('');
  const count = (p: Phase) => queue.photos.filter(row => row.photo.phase === p).length;
  const complete = count('BEFORE') >= PHOTO_MIN_PER_PHASE && count('AFTER') >= PHOTO_MIN_PER_PHASE;
  const enabled = ready && !busy && gps.inside && gps.accurate && count(phase) < PHOTO_MAX_PER_PHASE;

  function finish(message = '') {
    setError(message);
    setShot(undefined);
    setBusy(false);
    lock.current = false;
  }
  async function capture() {
    if (lock.current || !enabled || !camera.current || !gps.fix) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try { setShot(await shoot(camera.current, gps.fix, phase)); }
    catch { finish('Không chụp được ảnh. Thử lại.'); }
  }
  async function save() {
    if (!shot || !surface.current || !lock.current) return;
    try {
      await persist(work, shot, surface.current);
      if (shot.phase === 'BEFORE' && !count('AFTER')) setPhase('AFTER');
      finish();
    } catch { finish('Không lưu được ảnh. Kiểm tra bộ nhớ và thử lại.'); }
  }
  function send() {
    try {
      submit(work, note);
      router.dismissTo('/');
    } catch { setError('Không thể lưu báo cáo. Thử lại.'); }
  }
  return { gps, cameraRef, surfaceRef, permission, ask, phase, setPhase, flash, front, ready, setReady,
    busy, shot, error, setError, review, setReview, note, setNote, count, complete, enabled, capture,
    save, finish, send, flip: () => { setReady(false); setFront(!front); },
    toggleFlash: () => setFlash(flash === 'auto' ? 'on' : flash === 'on' ? 'off' : 'auto') };
}
