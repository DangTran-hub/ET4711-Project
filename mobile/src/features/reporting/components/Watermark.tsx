import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';
import type { Reading } from '@/lib/location';

export function Watermark({ fix, time }: { fix: Reading; time: Date }) {
  const { location, heading, accuracy } = fix;
  const direction = heading == null ? '—' : heading.toFixed(1) + '° ' +
    ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'][Math.round(heading / 45) % 8];
  const date = time.toLocaleDateString('en-GB') + ' ' + time.toTimeString().slice(0, 8);
  const lines = [
    ['location', '#ff766b', 'Tọa độ: ' + location.lat.toFixed(4) + ', ' + location.lng.toFixed(4)],
    ['calendar', '#ffacaf', date],
    ['cellular', '#5dd797', 'GPS: ±' + Math.round(accuracy) + ' m'],
    ['compass', '#59c4fe', 'Hướng: ' + direction],
    ['camera', '#c3d0dc', 'CAMERA TRONG ỨNG DỤNG'],
  ] as const;
  return <View style={{ backgroundColor: '#14202dcc', borderRadius: 10, padding: 9, gap: 3, alignSelf: 'flex-start' }}>
    {lines.map(([name, color, label]) => <View key={name} style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}>
      <Ionicons name={name} color={color} size={13} />
      <Text style={{ color: 'white', fontFamily: 'monospace', fontSize: 12 }}>{label}</Text>
    </View>)}
  </View>;
}
