import { colors } from '@/components/colors';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GEOFENCE_RADIUS_M, GPS_MAX_ACCURACY_M } from '@/config/constants';
import type { Work, state } from '@/features/sync-queue';
import { SiteMap } from '../components/SiteMap';
import { palette } from '../components/TicketCard';
import { useCheckIn } from '../hooks/useCheckIn';
import { uploadMessage } from '../queueDisplay';
import { countdown, statuses, type Job } from '../jobs';

type Props = { work: Job & Work; queue: ReturnType<typeof state> };
export function TicketDetailScreen({ work, queue }: Props) {
  const gps = useCheckIn(work, queue);
  const { fix, inside, accurate, now } = gps;
  const [backgroundColor, color] = palette[work.status];
  const created = new Date(work.createdAt ?? work.assignedAt);
  const waiting = work.status === 'PENDING_REVIEW';
  const message = gps.saveError || (queue.retry ? 'Kiểm tra lại GPS khi trực tuyến và chụp lại ảnh.'
    : queue.repairReport ? 'Máy chủ chưa nhận báo cáo. Gửi lại ảnh gốc và báo cáo đã lưu trên máy.'
    : queue.failed?.type === 'UPLOAD_PHOTO' ? uploadMessage(queue.failed.lastErrorCode, queue.submitted)
    : queue.failed ? 'Lỗi đồng bộ • ' + queue.failed.lastErrorCode
    : queue.pending ? 'Đang chờ đồng bộ' : work.status === 'IN_PROGRESS' ? 'Đã xác nhận có mặt tại trạm'
    : work.rejectReason || 'Xác nhận có mặt tại trạm và bắt đầu xử lý sự cố');
  return (
    <SafeAreaView style={s.page}>
      <StatusBar style="dark" />
      <View style={[s.row, s.header]}>
        <Pressable hitSlop={12} onPress={() => router.dismissTo('/')}><Ionicons name="arrow-back" size={24} /></Pressable>
        <Text style={[s.title, { flex: 1 }]}>Chi tiết phiếu</Text>
        <Text style={[s.pill, { backgroundColor, color }]}>{statuses[work.status]}</Text>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.card}>
          <Text style={s.title}>{work.deviceName}</Text>
          {work.siteName && <Text style={s.muted}>{work.siteName}</Text>}
          <Text style={s.line}>{work.description}</Text>
          <View style={[s.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
            <Text style={[s.pill, { color: '#ad5405', backgroundColor: '#fff7e5' }]}>
              <Ionicons name="timer-outline" size={14} /> SLA: {work.slaMinutes} phút ({countdown(work.slaDeadline - now)})
            </Text>
            <Text style={s.small}><Ionicons name="time-outline" size={14} /> Tạo lúc {created.toTimeString().slice(0, 5)}</Text>
          </View>
        </View>
        <SiteMap site={work.location} user={fix?.location} inside={inside} />
        <View style={s.card}>
          {gps.error ? <Pressable onPress={gps.retry}><Text style={s.fail}>Không có GPS • Bật vị trí và thử lại</Text></Pressable>
            : !fix ? <Text style={s.muted}>Đang tìm GPS…</Text> : <>
              <Text style={[s.pill, inside ? s.ok : s.fail]}>● {inside ? 'ĐÃ Ở TRONG VÙNG (INSIDE)' : 'NGOÀI VÙNG'}</Text>
              <Text style={s.line}><Ionicons name="location" color="#2964ed" size={18} /> Khoảng cách: <Text style={s.bold}>
                {Math.round(gps.distance!)} m {inside ? '≤' : '>'} {GEOFENCE_RADIUS_M} m</Text></Text>
              <Text style={s.line}><Ionicons name="cellular" size={17} color="#0ba568" /> Độ chính xác GPS: <Text style={s.bold}>±{Math.round(fix.accuracy)} m</Text>
                <Text style={{ color: accurate ? '#077454' : '#ad2523' }}> ● {accurate ? 'Đạt' : 'Yếu'}</Text> (≤ {GPS_MAX_ACCURACY_M} m)</Text>
              <Text style={s.small}>Cập nhật: {Math.max(0, Math.floor((now - fix.timestamp) / 1000))}s trước</Text>
            </>}
        </View>
      </ScrollView>
      <View style={s.footer}>
        {queue.failed?.type === 'UPLOAD_PHOTO' && !waiting && !queue.submitted &&
          <Pressable accessibilityRole="button" onPress={gps.retryUpload} hitSlop={6}>
            <Text style={s.fail}>Ảnh đã lưu trên máy · Gửi lại ảnh</Text>
          </Pressable>}
        {(queue.repairReport || queue.failed?.type === 'UPLOAD_PHOTO') && !waiting && queue.submitted ?
          <Pressable accessibilityRole="button" onPress={gps.retryUpload} style={s.button}>
            <Ionicons name="cloud-upload-outline" size={21} color="white" />
            <Text style={s.action}>Gửi lại báo cáo</Text>
          </Pressable> :
        <Pressable disabled={!gps.enabled} onPress={gps.proceed} style={[s.button, !gps.enabled && { opacity: 0.5 }]}>
          <Ionicons name={queue.working ? 'camera' : 'play'} size={21} color="white" />
          <Text style={s.action}>{waiting ? 'Chờ duyệt' : queue.working ? 'Chụp ảnh nghiệm thu'
            : queue.failed && !queue.retry ? 'Lỗi đồng bộ'
            : queue.submitted && !queue.retry ? 'Đang chờ đồng bộ'
            : 'Bắt đầu làm việc'}</Text>
        </Pressable>}
        <Text style={s.small}>{waiting && !queue.pending ? 'Đã gửi báo cáo' : message}</Text>
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: 'white' },
  content: { flexGrow: 1, padding: 16, gap: 16, backgroundColor: colors.canvas },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  header: { padding: 16, borderBottomWidth: 1, borderColor: colors.line },
  card: { backgroundColor: 'white', borderRadius: 18, borderWidth: 1, borderColor: colors.line,
    padding: 16, gap: 11, elevation: 3, shadowColor: '#51617a' },
  title: { fontSize: 20, fontWeight: '700', color: colors.navy },
  muted: { fontSize: 14, color: colors.muted },
  small: { fontSize: 12, color: '#515b6d' },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5,
    fontSize: 12, fontWeight: '600', borderRadius: 20 },
  ok: { backgroundColor: '#cef8e5', color: '#086344' },
  fail: { backgroundColor: '#fff0ef', color: '#ad2523' },
  line: { color: '#192234', fontSize: 14 },
  bold: { fontWeight: '700' },
  footer: { padding: 16, alignItems: 'center', gap: 9, borderTopWidth: 1, borderColor: colors.line },
  button: { flexDirection: 'row', gap: 8, borderRadius: 14, backgroundColor: colors.blue, minHeight: 52,
    alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center' },
  action: { color: 'white', fontSize: 16, fontWeight: '600' },
});
