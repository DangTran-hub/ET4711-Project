import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { GEOFENCE_RADIUS_M } from '@/config/constants';
import type { Point } from '@/utils/haversine';

// Web Mercator tile coordinates, with the incident at the center of the viewport.
function project({ lat, lng }: Point, world: number) {
  const angle = Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180;
  return { x: world * (lng + 180) / 360, y: world * (1 - Math.asinh(Math.tan(angle)) / Math.PI) / 2 };
}

export function SiteMap({ site, user, inside }: { site: Point; user?: Point; inside: boolean }) {
  const [zoom, setZoom] = useState(17);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const n = 2 ** zoom;
  const tile = 300;
  const world = n * tile;
  const center = project(site, world);
  const me = user && project(user, world);
  const scale = world / (40075017 * Math.cos(Math.min(85, Math.abs(site.lat)) * Math.PI / 180));
  const radius = GEOFENCE_RADIUS_M * scale;
  const x = me && ((me.x - center.x + world * 1.5) % world - world / 2);
  const y = me && me.y - center.y;
  const tiles = [];
  for (let i = Math.floor((center.x - width / 2) / tile); i * tile < center.x + width / 2; i++) {
    for (let j = Math.max(0, Math.floor((center.y - height / 2) / tile)); j < n && j * tile < center.y + height / 2; j++) {
      const uri = 'https://tile.openstreetmap.org/' + zoom + '/' + ((i + n) % n) + '/' + j + '.png';
      tiles.push(<Image key={uri} source={{ uri, headers: { 'User-Agent': 'ET4711-FieldService/1.0 (com.et4711.fieldservice.dev)' } }}
        style={{ position: 'absolute', left: width / 2 + i * tile - center.x, top: height / 2 + j * tile - center.y,
          width: tile + 1, height: tile + 1, opacity: 0.34 }} />);
    }
  }
  return (
    <View style={s.map} onLayout={e => setSize(e.nativeEvent.layout)}>
      {tiles}
      <View style={{ position: 'absolute', width: 2 * radius, height: 2 * radius, borderRadius: radius,
        borderWidth: 2, borderStyle: 'dashed', borderColor: '#41b7a4', backgroundColor: '#45b6a62e' }} />
      <Text style={[s.label, { position: 'absolute', bottom: height / 2 + radius + 4 }]}>Bán kính {GEOFENCE_RADIUS_M} m</Text>
      <View style={[s.pin, { transform: [{ translateY: -12 }] }]}>
        <Ionicons name="location" size={38} color="#2964ed" />
        <Text style={s.label}>Vị trí trạm</Text>
      </View>
      {x != null && y != null && Math.abs(x) < width / 2 && Math.abs(y) < height / 2 &&
        <View style={[s.pin, { transform: [{ translateX: x }, { translateY: y + 12 }] }]}>
          <View style={s.halo}><View style={s.dot} /></View>
          <Text style={[s.label, { color: '#006547', textAlign: 'center' }]}>Bạn{inside ? '\n(Đang ở trong vùng)' : ''}</Text>
        </View>}
      <View style={s.zoom}>
        {[1, -1].map(d => <Pressable key={d} onPress={() => setZoom(z => Math.max(2, Math.min(19, z + d)))}>
          <Text style={{ fontSize: 22, textAlign: 'center', width: 34, lineHeight: 34 }}>{d > 0 ? '+' : '−'}</Text>
        </Pressable>)}
      </View>
      <Text style={s.credit} onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}>© OpenStreetMap</Text>
    </View>
  );
}
const s = StyleSheet.create({
  map: { flexGrow: 1, height: 260, maxHeight: 380, backgroundColor: '#eff4f6', borderRadius: 12,
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#dae0e8' },
  pin: { position: 'absolute', alignItems: 'center' },
  label: { fontWeight: '600', fontSize: 12, textShadowColor: 'white', textShadowRadius: 3 },
  zoom: { position: 'absolute', bottom: 35, right: 12, backgroundColor: 'white', borderRadius: 5, elevation: 3 },
  halo: { backgroundColor: '#10b98145', padding: 8, borderRadius: 22 },
  dot: { backgroundColor: '#0fb879', width: 19, height: 19, borderRadius: 10, borderWidth: 2, borderColor: 'white' },
  credit: { position: 'absolute', bottom: 5, right: 6, fontSize: 11, backgroundColor: '#ffffffdc' },
});
