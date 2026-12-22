import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { watchPosition, type Reading } from '@/lib/location';
import { GEOFENCE_WATCH_INTERVAL_MS } from '@/config/constants';

export function usePosition() {
  const [reading, setReading] = useState<Reading>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let stop: (() => void) | undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    function resume() {
      stop?.();
      setReading(undefined);
      setError(false);
      stop = watchPosition(fix => { setReading(fix); setError(false); }, () => {
        setReading(undefined); setError(true);
      });
    }
    resume();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') resume();
      else { stop?.(); setReading(undefined); }
    });
    return () => { clearInterval(timer); sub.remove(); stop?.(); };
  }, [attempt]);
  const stale = reading && now - reading.timestamp > 3 * GEOFENCE_WATCH_INTERVAL_MS;
  return { now, fix: stale ? undefined : reading, error: error || stale, retry: () => setAttempt(n => n + 1) };
}
