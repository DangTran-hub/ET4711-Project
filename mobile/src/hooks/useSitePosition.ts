import { GEOFENCE_RADIUS_M, GPS_MAX_ACCURACY_M } from '@/config/constants';
import { haversine, type Point } from '@/utils/haversine';
import { usePosition } from './usePosition';

export function useSitePosition(site: Point) {
  const gps = usePosition();
  const distance = gps.fix && haversine(gps.fix.location, site);
  const inside = distance != null && distance <= GEOFENCE_RADIUS_M;
  const accurate = !!gps.fix && gps.fix.accuracy <= GPS_MAX_ACCURACY_M;
  return { ...gps, distance, inside, accurate };
}
