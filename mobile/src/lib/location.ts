import * as Location from 'expo-location';
import { GEOFENCE_WATCH_INTERVAL_MS } from '@/config/constants';

export type Reading = {
  location: { lat: number; lng: number }; accuracy: number; heading: number | null;
  timestamp: number; mockLocationDetected: boolean;
};

export function watchPosition(receive: (reading: Reading) => void, fail: () => void) {
  let stopped = false;
  let heading: number | null = null;
  const watchers: Location.LocationSubscription[] = [];
  function register(watcher: Location.LocationSubscription) {
    if (stopped) watcher.remove();
    else watchers.push(watcher);
  }
  async function start() {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (stopped) return;
    if (!permission.granted || !await Location.hasServicesEnabledAsync()) return fail();
    void Location.watchHeadingAsync(value => {
      const angle = value.trueHeading >= 0 ? value.trueHeading : value.magHeading;
      heading = angle >= 0 && angle < 360 ? angle : null;
    }).then(register).catch(() => {});
    register(await Location.watchPositionAsync({
      accuracy: Location.Accuracy.High, timeInterval: GEOFENCE_WATCH_INTERVAL_MS, distanceInterval: 0,
      mayShowUserSettingsDialog: false,
    }, ({ coords, timestamp, mocked }) => {
      if (stopped) return;
      if (coords.accuracy == null) return fail();
      receive({ location: { lat: coords.latitude, lng: coords.longitude }, timestamp,
        accuracy: coords.accuracy, heading, mockLocationDetected: !!mocked });
    }, fail));
  }
  start().catch(fail);
  return () => { stopped = true; watchers.forEach(w => w.remove()); };
}
