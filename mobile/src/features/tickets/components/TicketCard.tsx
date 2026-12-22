import Ionicons from '@expo/vector-icons/Ionicons';
import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { haversine, type Point } from '@/utils/haversine';
import { countdown, statuses, type Job } from '../jobs';

export const palette = {
  ASSIGNED: ['#edf3ff', '#153fae', '#3066df'],
  IN_PROGRESS: ['#e6f9fa', '#116b7d', '#40a6b4'],
  REJECTED: ['#fff0f0', '#aa201e', '#e65757'],
  PENDING_REVIEW: ['#fff7e4', '#a95509', '#f7c24b'],
};

function Deadline({ deadline }: { deadline: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const color = deadline > now ? '#1746aa' : '#ad2523';
  return (
    <View style={[s.badge, { backgroundColor: '#fff8e5' }]}>
      <Feather name="clock" size={13} color={color} />
      <Text style={[s.label, { color }]}>SLA {countdown(deadline - now)}</Text>
    </View>
  );
}

type Props = { job: Job; location?: Point; onPress: () => void; task?: { type: string; status: string } };

export function TicketCard({ job, location, onPress, task }: Props) {
  const [backgroundColor, color, dot] = palette[job.status];
  const time = new Date(job.assignedAt);
  const distance = location && haversine(location, job.location);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.card}>
      <View style={s.row}>
        <Text numberOfLines={1} style={[s.label, s.id]}>#{job.id}</Text>
        <Ionicons name="stopwatch-outline" size={15} color="#596274" />
        <Text style={s.muted}>{time.toTimeString().slice(0, 5)}</Text>
      </View>
      <View style={s.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={2} style={s.title}>{job.deviceName}</Text>
          <Text numberOfLines={1} style={s.muted}>{job.siteName || job.description}</Text>
        </View>
        <Feather name="chevron-right" size={21} color="#626b7c" />
      </View>
      <View style={s.tags}>
        <View style={[s.badge, { backgroundColor }]}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot }} />
          <Text style={[s.label, { color }]}>{statuses[job.status]}</Text>
        </View>
        {distance !== undefined && (
          <View style={[s.badge, { backgroundColor: '#f4f5f7' }]}>
            <Feather name="map-pin" size={13} color="#293246" />
            <Text style={{ fontSize: 12.5, color: '#293246' }}>
              {distance < 1000 ? Math.round(distance) + ' m' : (distance / 1000).toFixed(1) + ' km'}
            </Text>
          </View>
        )}
        {task && <Text style={s.muted}>{task.status === 'FAILED_PERMANENT' ? 'Lỗi đồng bộ'
          : task.status === 'SYNCING' ? 'Đang gửi' : task.type === 'CHECK_IN'
            ? 'Đã xác nhận, chờ đồng bộ' : 'Chờ đồng bộ'}</Text>}
        {job.status === 'ASSIGNED' && <Deadline deadline={job.slaDeadline} />}
        {job.rejectReason && (
          <View style={[s.badge, { backgroundColor, flexShrink: 1 }]}>
            <Feather name="alert-triangle" size={13} color={color} />
            <Text numberOfLines={1} style={[s.label, { color, flexShrink: 1 }]}>{job.rejectReason}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    marginHorizontal: 16, marginBottom: 12, padding: 14, paddingVertical: 15, gap: 7, backgroundColor: 'white',
    borderWidth: 1, borderColor: '#dfe2e7', borderRadius: 12, elevation: 2, shadowColor: '#737989',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 17, fontWeight: '500', color: '#101827' },
  muted: { color: '#596274', fontSize: 12.5 },
  id: { color: '#153fae', backgroundColor: '#eef4ff', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6, marginRight: 'auto', flexShrink: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20, paddingHorizontal: 8, minHeight: 24 },
  label: { fontSize: 12.5, fontWeight: '500' },
});
