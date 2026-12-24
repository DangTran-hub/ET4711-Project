import Feather from '@expo/vector-icons/Feather';
import { type ComponentProps } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/components/colors';
import { deviceLabel } from '../services/deviceInfo';

type Props = {
  displayName: string;
  email: string;
  duty?: boolean;
  gps: string;
  gpsError: boolean;
  online: boolean;
  summary: { label: string; count?: number }[];
  error: string;
  retry: () => void;
  queueCount: number;
  queueLoading: boolean;
  queueError: string;
  openQueue: () => void;
  openJobs: () => void;
  onLogout: () => void;
};

const { navy, muted, blue } = colors;
const green = '#099775';
const red = '#c61d18';
const accents = [navy, green, '#204ac4'];

type RowProps = {
  icon: ComponentProps<typeof Feather>['name'];
  title: string;
  detail: string;
  onPress?: () => void;
  danger?: boolean;
  detailColor?: string;
};

function Row({ icon, title, detail, onPress, danger, detailColor = muted }: RowProps) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [s.row, pressed && s.pressed]}>
      <Feather name={icon} size={18} color={danger ? red : '#414e61'} />
      <View style={s.body}>
        <Text style={[s.title, danger && { color: red }]}>{title}</Text>
        <Text style={[s.small, { color: detailColor }]}>{detail}</Text>
      </View>
      {onPress && <Feather name="chevron-right" size={20} color={muted} />}
    </Pressable>
  );
}

export function ProfileScreen(props: Props) {
  const { displayName, email, duty, online, gpsError, error, queueError, queueLoading } = props;
  const initials = displayName.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0])
    .join('').toUpperCase().replaceAll('Đ', 'D');
  const shift = duty === undefined ? (error ? 'Chưa rõ ca trực' : 'Đang tải…')
    : duty ? 'Đang trong ca (On Duty)' : 'Ngoài ca trực';
  const gps = !duty || !online ? 'GPS tạm dừng' : gpsError ? 'Kiểm tra quyền GPS' : props.gps;
  const openSettings = () => Linking.openSettings();

  return (
    <>
      <View style={s.header}>
        <Text accessibilityRole="header" style={s.heading}>Tài khoản</Text>
        <Pressable accessibilityLabel="Cài đặt ứng dụng" accessibilityRole="button" hitSlop={12}
          onPress={openSettings}>
          <Feather name="settings" size={22} color="#344155" />
        </Pressable>
      </View>
      <ScrollView style={s.scroll} contentContainerStyle={s.content}>
        <View style={[s.card, s.identity]}>
          <View style={s.avatar}>
            <Text adjustsFontSizeToFit numberOfLines={1} style={s.initials}>{initials || email[0]?.toUpperCase()}</Text>
            <View style={[s.dot, { backgroundColor: duty ? colors.mint : muted }]} />
          </View>
          <View style={[s.body, s.details]}>
            <Text style={s.name}>{displayName || 'Kỹ thuật viên'}</Text>
            <Text style={s.role}>KỸ THUẬT VIÊN (TECHNICIAN)</Text>
            <Text style={[s.small, s.status, duty && { color: green }]}>● {shift}</Text>
            <Text style={s.small}>{email}</Text>
          </View>
        </View>
        <View style={s.stats}>
          {props.summary.map(({ label, count }, index) => (
            <View key={label} style={[s.card, s.stat]}>
              <Text style={[s.heading, { color: accents[index] }]}>{count ?? (error ? '—' : '…')}</Text>
              <Text style={s.small}>{label}</Text>
            </View>
          ))}
        </View>
        {error && <Pressable accessibilityRole="button" onPress={props.retry}>
          <Text style={s.small}>{error} · <Text style={{ color: blue }}>Thử lại</Text></Text>
        </Pressable>}
        <Text style={s.section}>Thông tin cá nhân</Text>
        <View style={s.card}>
          <Row icon="user" title="Hồ sơ cá nhân" detail={[displayName, email].filter(Boolean).join(' • ')} />
          <View style={s.line} />
          <Row icon="calendar" title="Ca trực hiện tại" detail={shift} onPress={props.openJobs} />
        </View>
        <Text style={s.section}>Hệ thống & Kết nối</Text>
        <View style={s.card}>
          <Row icon="radio" title="Trạng thái GPS & mạng" onPress={openSettings}
            detailColor={online && !gpsError ? green : muted}
            detail={gps + (online ? ' • Trực tuyến' : ' • Ngoại tuyến')} />
          <View style={s.line} />
          <Row icon="refresh-cw" title="Hàng đợi offline" onPress={props.openQueue}
            detail={queueError || (queueLoading ? 'Đang tải…' : props.queueCount + ' mục đang chờ đồng bộ')} />
          {!!deviceLabel && <>
            <View style={s.line} />
            <Row icon="smartphone" title="Thông số thiết bị" detail={deviceLabel} />
          </>}
        </View>
        <Text style={s.section}>Bảo mật & Ứng dụng</Text>
        <View style={s.card}>
          <Row icon="log-out" title="Đăng xuất tài khoản" danger onPress={props.onLogout}
            detail="Chỉ đăng xuất khi không còn mục chờ đồng bộ" />
        </View>
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    minHeight: 60, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: colors.line },
  heading: { fontSize: 21.5, fontWeight: '700', color: navy },
  scroll: { backgroundColor: '#f8f9fb' },
  content: { padding: 16, paddingBottom: 24 },
  card: { backgroundColor: 'white', borderColor: '#dce0e6', borderWidth: 1,
    borderRadius: 11, elevation: 2, shadowColor: '#778397' },
  identity: { flexDirection: 'row', padding: 16, gap: 16 },
  avatar: { width: 68, height: 68, borderRadius: 34, backgroundColor: blue,
    alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 27, color: 'white', fontWeight: '700' },
  dot: { position: 'absolute', right: 1, bottom: 1, width: 18, height: 18,
    borderRadius: 9, borderWidth: 2, borderColor: 'white' },
  body: { flex: 1 },
  details: { gap: 4 },
  name: { fontSize: 19, fontWeight: '700', color: navy, includeFontPadding: false },
  role: { alignSelf: 'flex-start', backgroundColor: '#edf4ff', color: '#204ac4',
    fontSize: 12.5, fontWeight: '600', paddingVertical: 4, paddingHorizontal: 9, borderRadius: 16 },
  small: { color: muted, fontSize: 12.5, lineHeight: 17 },
  status: { fontWeight: '600' },
  stats: { flexDirection: 'row', gap: 12, marginTop: 16 },
  stat: { flex: 1, minHeight: 69, alignItems: 'center', justifyContent: 'center', gap: 2 },
  section: { color: muted, fontSize: 12.5, fontWeight: '600', marginTop: 12, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 13,
    minHeight: 52, paddingVertical: 7 },
  pressed: { opacity: 0.6 },
  title: { color: navy, fontWeight: '500', fontSize: 15, lineHeight: 20 },
  line: { height: 1, backgroundColor: '#e2e5ea' },
});
