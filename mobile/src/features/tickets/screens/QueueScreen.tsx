import { colors } from '@/components/colors';
import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { useMyTickets } from '../hooks/useMyTickets';
import { groupQueue, queueStatus } from '../queueDisplay';

const { blue } = colors;
type Props = Pick<ReturnType<typeof useMyTickets>, 'jobs' | 'queue' | 'online' | 'queueLoading' |
  'queueError' | 'refreshQueue' | 'retryCheckIn' | 'retryUpload'>;

export function QueueScreen({ jobs, queue, online, queueLoading, queueError, refreshQueue, retryCheckIn, retryUpload }: Props) {
  if (queueLoading) return <ActivityIndicator style={s.center} color={blue} />;
  if (queueError || !queue.length) return (
    <View style={s.center}>
      <View style={[s.icon, !!queueError && s.warning]}>
        <Feather name={queueError ? 'alert-circle' : 'check-circle'} size={34} color={queueError ? '#b42318' : blue} />
      </View>
      <Text style={s.title}>{queueError || 'Hàng đợi trống'}</Text>
      {queueError ? (
        <Pressable accessibilityRole="button" style={s.button} onPress={refreshQueue}>
          <Text style={s.buttonText}>Thử lại</Text>
        </Pressable>
      ) : <Text style={s.body}>Không có dữ liệu nào đang chờ gửi.</Text>}
    </View>
  );

  const groups = groupQueue(queue);
  const byId = new Map(jobs?.map(job => [job.id, job]));
  const needsAction = groups.filter(group => queueStatus(group.first, online).failed).length;
  return (
    <FlatList data={groups} keyExtractor={item => item.ticketId} contentContainerStyle={s.list}
      ListHeaderComponent={
        <View style={s.summary}>
          <Feather name={online ? 'upload-cloud' : 'wifi-off'} size={24} color={blue} />
          <View style={s.column}>
            <Text style={s.title}>{queue.length} mục · {groups.length} công việc</Text>
            <Text style={s.body}>{needsAction ? `${needsAction} công việc cần bạn xử lý.`
              : online ? 'Các mục sẽ biến mất sau khi gửi thành công.'
              : 'Ứng dụng sẽ tự gửi khi có mạng trở lại.'}</Text>
          </View>
        </View>
      }
      renderItem={({ item }) => {
        const job = byId.get(item.ticketId);
        const submitted = queue.some(task => task.ticketId === item.ticketId && task.type === 'SUBMIT_REPORT');
        const status = queueStatus(item.first, online, submitted);
        const color = status.failed ? '#b42318' : blue;
        return (
          <View style={s.card}>
            <Pressable accessibilityRole="button" accessibilityHint="Mở chi tiết công việc"
              onPress={() => router.push({ pathname: '/work', params: { id: item.ticketId } })}
              style={({ pressed }) => [s.row, pressed && { opacity: 0.65 }]}>
              <View style={s.column}>
                <Text style={s.title}>{job?.deviceName || 'Công việc #' + item.ticketId.slice(0, 6)}</Text>
                {!!job && <Text style={s.body}>{job.siteName || job.description}</Text>}
              </View>
              <Feather name="chevron-right" size={21} color="#606a7c" />
            </Pressable>
            <Text style={s.items}>{Array.from(item.counts, ([label, count]) =>
              count > 1 ? label + ' × ' + count : label).join('  ·  ')}</Text>
            <View style={[s.status, status.failed && s.warning]}>
              <View style={s.row}>
                <Feather name={status.failed ? 'alert-circle' : item.first.status === 'SYNCING' ? 'upload-cloud' : 'clock'}
                  size={17} color={color} />
                <Text style={[s.label, { color }]}>{status.title}</Text>
              </View>
              <Text style={s.body}>{status.message}</Text>
              {item.blocked > 0 && <Text style={s.body}>{item.blocked} mục đang tạm dừng do lỗi này.</Text>}
            </View>
            {status.retryUpload && (
              <Pressable accessibilityRole="button" style={s.button} onPress={() => retryUpload(item.ticketId)}>
                <Text style={s.buttonText}>{submitted ? 'Gửi lại báo cáo' : 'Gửi lại ảnh'}</Text>
              </Pressable>
            )}
            {status.retry && (
              <Pressable accessibilityRole="button" style={s.button} onPress={() => retryCheckIn(item.ticketId)}>
                <Text style={s.buttonText}>Gửi lại xác nhận</Text>
              </Pressable>
            )}
          </View>
        );
      }} />
  );
}

const s = StyleSheet.create({
  center: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 12 },
  icon: { backgroundColor: '#eaf1ff', borderRadius: 36, padding: 18 },
  list: { padding: 16, gap: 14 },
  summary: { flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 6 },
  card: { padding: 16, borderRadius: 18, backgroundColor: 'white', borderWidth: 1, borderColor: colors.line, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  column: { flex: 1, gap: 4 },
  title: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  body: { color: '#515e72', fontSize: 14, lineHeight: 21 },
  items: { color: '#303d51', fontSize: 14, lineHeight: 21, borderTopWidth: 1, borderColor: '#edf0f5', paddingTop: 12 },
  status: { backgroundColor: '#eff5ff', borderRadius: 10, padding: 12, gap: 5 },
  warning: { backgroundColor: '#fff1ef' },
  label: { fontSize: 14, fontWeight: '700' },
  button: { borderRadius: 14, backgroundColor: blue, minHeight: 48, paddingHorizontal: 18, justifyContent: 'center' },
  buttonText: { color: 'white', textAlign: 'center', fontWeight: '600', fontSize: 15 },
});
