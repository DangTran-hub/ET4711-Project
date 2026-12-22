import * as Location from 'expo-location';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { GEOFENCE_WATCH_INTERVAL_MS, LOCATION_MIN_DISTANCE_M, LOCATION_MIN_INTERVAL_S } from '@/config/constants';
import { getFirebase } from '@/lib/firebase';
import { haversine, type Point } from '@/utils/haversine';

export type Fix = { location: Point; accuracy: number | null; heading: number | null };

function dutyRef(uid: string) {
  return doc(getFirebase()!.db, 'technicianLocations', uid);
}

export function observeDuty(uid: string, update: (active: boolean) => void, fail: () => void) {
  return onSnapshot(dutyRef(uid), snapshot => update(snapshot.data()?.isOnDuty === true), fail);
}

export function writeDuty(uid: string, isOnDuty: boolean, fix?: Fix) {
  return setDoc(dutyRef(uid), {
    isOnDuty, location: fix?.location ?? null, heading: fix?.heading ?? null,
    accuracy: fix?.accuracy ?? null, updatedAt: serverTimestamp(), schemaVersion: 1,
  });
}

export function trackShift(uid: string, update: (fix: Fix) => void, fail: () => void) {
  let stopped = false;
  let watcher: Location.LocationSubscription | undefined;
  let last: Point | undefined;
  let sent = 0;
  async function start() {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (stopped) return;
    const enabled = await Location.hasServicesEnabledAsync();
    if (stopped) return;
    if (!permission.granted || !enabled) return fail();
    watcher = await Location.watchPositionAsync({
      accuracy: Location.Accuracy.High, timeInterval: GEOFENCE_WATCH_INTERVAL_MS,
      mayShowUserSettingsDialog: false, distanceInterval: 0,
    }, ({ coords }) => {
      if (stopped) return;
      const location = { lat: coords.latitude, lng: coords.longitude };
      const fix = { location, accuracy: coords.accuracy, heading: coords.heading != null && coords.heading >= 0 ? coords.heading : null };
      update(fix);
      if (last && Date.now() - sent < LOCATION_MIN_INTERVAL_S * 1000
        && haversine(last, location) < LOCATION_MIN_DISTANCE_M) return;
      last = location;
      sent = Date.now();
      writeDuty(uid, true, fix).catch(() => { if (!stopped) fail(); });
    }, () => { if (!stopped) fail(); });
    if (stopped) watcher.remove();
  }
  start().catch(() => { if (!stopped) fail(); });
  return () => { stopped = true; watcher?.remove(); };
}
