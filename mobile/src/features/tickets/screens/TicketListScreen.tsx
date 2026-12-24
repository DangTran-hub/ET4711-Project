import { colors } from '@/components/colors';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { QueueScreen } from './QueueScreen';
import { ProfileScreen } from '@/features/profile';
import { ChatScreen } from '@/features/chat';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator, Alert, BackHandler, FlatList, Linking, Pressable, ScrollView,
  StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GPS_MAX_ACCURACY_M } from '@/config/constants';
import { palette, TicketCard } from '../components/TicketCard';
import { useMyTickets } from '../hooks/useMyTickets';
import { statuses, type Status } from '../jobs';

const { blue, mint: green, muted: gray } = colors;
const filters = [undefined, ...Object.keys(statuses) as Status[]];

type Props = { uid: string; displayName: string; email: string; signOut: () => Promise<void> };

export function TicketListScreen({ uid, displayName, email, signOut }: Props) {
  const model = useMyTickets(uid);
  const { queue, online, duty, fix, jobs, error, gpsError, approval } = model;
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const showingQueue = tab === 'queue';
  const showingProfile = tab === 'profile';
  const showingJobs = !showingQueue && !showingProfile && tab !== 'chat';
  useFocusEffect(useCallback(() => {
    if (showingJobs) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      router.setParams({ tab: 'jobs' });
      return true;
    });
    return () => back.remove();
  }, [showingJobs]));
  const accuracy = fix?.accuracy;
  const gps = accuracy == null ? 'Đang tìm GPS'
    : `GPS ${accuracy <= GPS_MAX_ACCURACY_M ? 'Đạt' : 'Yếu'} (±${Math.round(accuracy)} m)`;
  const confirmLogout = () => model.queueError || model.queueLoading
    ? Alert.alert('Chưa thể đăng xuất', 'Vui lòng kiểm tra hàng đợi trước khi đăng xuất.')
    : queue.length ? Alert.alert('Còn công việc chưa đồng bộ', 'Vui lòng đồng bộ trước khi đăng xuất.')
    : Alert.alert('Tài khoản', duty ? 'Đăng xuất sẽ không kết thúc ca trực.' : undefined, [
    { text: 'Đóng' }, { text: 'Đăng xuất', onPress: async () => {
      try {
        await signOut();
        router.setParams({ tab: 'jobs' });
      } catch {
        Alert.alert('Không thể đăng xuất', 'Vui lòng thử lại.');
      }
    } },
  ]);

  if (tab === 'chat') return (
    <ChatScreen uid={uid} online={online} back={() => router.setParams({ tab: 'jobs' })} />
  );

  return (
    <SafeAreaView style={s.page}>
      <StatusBar style="dark" />
      {showingProfile ? (
        <ProfileScreen displayName={displayName} email={email} duty={duty}
          gps={gps} gpsError={gpsError} online={online}
          summary={model.summary}
          error={error} retry={model.retry}
          queueCount={queue.length} queueLoading={model.queueLoading} queueError={model.queueError}
          openQueue={() => router.setParams({ tab: 'queue' })}
          openJobs={() => router.setParams({ tab: 'jobs' })} onLogout={confirmLogout} />
      ) : <>
      <View style={s.header}>
        <Image source={require('../../../../assets/mark.png')} style={s.logo} accessibilityLabel="TrạmLink" />
        <Text accessibilityRole="header" style={s.heading}>{showingQueue ? 'Hàng đợi' : 'Công việc của tôi'}</Text>
        <View style={[s.dot, { backgroundColor: online ? green : gray }]} />
        <Text style={s.muted}>{online ? 'Trực tuyến' : 'Ngoại tuyến'}</Text>
      </View>
      <View style={s.main}>
        {approval && (
          <View style={s.notice} accessibilityLiveRegion="polite">
            <Feather name="check-circle" size={22} color="#087553" />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.noticeTitle}>Đã duyệt nghiệm thu</Text>
              <Text numberOfLines={2} style={s.muted}>
                {[approval.deviceName, approval.siteName].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Pressable accessibilityRole="button" hitSlop={10} onPress={model.dismissNotice}>
              <Text style={s.noticeTitle}>Đã xem</Text>
            </Pressable>
          </View>
        )}
        {showingQueue ? <QueueScreen {...model} /> : <>
        <View style={s.shift}>
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={s.title}>Ca trực</Text>
            <Pressable disabled={!gpsError} onPress={() => Linking.openSettings()} style={s.row}>
              <View style={[s.dot, { backgroundColor: duty ? green : gray }]} />
              <Text style={[s.shiftStatus, gpsError && s.settings]}>
                {duty === undefined ? 'Đang tải…' : !duty ? 'Ngoài ca trực' : gpsError
                  ? 'Bật GPS và cấp quyền vị trí' : online ? 'Đang trong ca • ' + gps : 'Đang trong ca'}
              </Text>
            </Pressable>
          </View>
          <Pressable accessibilityRole="switch" accessibilityLabel="Ca trực" hitSlop={8}
            accessibilityState={{ checked: !!duty, disabled: model.disabled }}
            disabled={model.disabled} onPress={model.toggle}
            style={[s.switch, { backgroundColor: duty ? green : '#cdd3dc',
              alignItems: duty ? 'flex-end' : 'flex-start', opacity: model.disabled ? 0.6 : 1 }]}>
            <View style={s.thumb} />
          </Pressable>
        </View>
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
            {filters.map(status => {
              const selected = model.filter === status;
              const [background, color] = palette[status ?? 'ASSIGNED'];
              return (
                <Pressable key={status ?? 'ALL'} accessibilityRole="button" accessibilityState={{ selected }}
                  onPress={() => model.setFilter(status)}
                  style={[s.filter, { backgroundColor: selected ? blue : background }]}>
                  <Text style={[s.label, { color: selected ? 'white' : color }]}>
                    {status ? statuses[status] : `Tất cả (${jobs?.length ?? 0})`}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
        {model.push.status === 'DENIED' && (
          <Pressable style={s.message} onPress={() => Linking.openSettings()}>
            <Text style={s.muted}>Thông báo công việc đang tắt.</Text><Text style={s.link}>Cài đặt</Text>
          </Pressable>
        )}
        {model.push.status === 'FAILED' && (
          <Pressable style={s.message} onPress={model.push.retry}>
            <Text style={s.muted}>Chưa đăng ký được thông báo.</Text><Text style={s.link}>Thử lại</Text>
          </Pressable>
        )}
        {error && (
          <Pressable style={s.message} onPress={model.retry}>
            <Text style={s.muted}>{error}</Text><Text style={s.link}>Thử lại</Text>
          </Pressable>
        )}
        <FlatList data={model.visible} keyExtractor={job => job.id}
          ListEmptyComponent={error ? undefined : !jobs ? <ActivityIndicator color={blue} /> :
            <Text style={[s.message, s.muted]}>Chưa có công việc</Text>}
          renderItem={({ item }) => (
            <TicketCard job={item} location={fix?.location}
              task={queue.find(task => task.ticketId === item.id)}
              onPress={() => router.push({ pathname: '/work', params: { id: item.id } })} />
          )} />
        </>}
      </View>
      </>}
      <View style={s.nav}>
        <Pressable style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: showingJobs }}
          onPress={() => showingJobs ? model.setFilter(undefined) : router.setParams({ tab: 'jobs' })}>
          <View style={showingJobs && s.highlight}>
            <MaterialCommunityIcons name={showingJobs ? 'clipboard-list' : 'clipboard-list-outline'} color={showingJobs ? blue : gray} size={22} />
          </View>
          <Text style={showingJobs ? s.selected : s.muted}>Công việc</Text>
        </Pressable>
        <Pressable style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: showingQueue }}
          onPress={() => router.setParams({ tab: 'queue' })}>
          <View style={showingQueue && s.highlight}>
            <View>
              <Feather name="list" size={22} color={showingQueue ? blue : gray} />
              {queue.length > 0 && <Text style={s.count}>{queue.length}</Text>}
            </View>
          </View>
          <Text style={showingQueue ? s.selected : s.muted}>
            Hàng đợi{queue.length > 0 ? ` (${queue.length})` : ''}
          </Text>
        </Pressable>
        <Pressable style={s.tab} accessibilityRole="tab" onPress={() => router.setParams({ tab: 'chat' })}>
          <Feather name="message-circle" size={22} color={gray} />
          <Text style={s.muted}>Trò chuyện</Text>
        </Pressable>
        <Pressable style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: showingProfile }}
          onPress={() => router.setParams({ tab: 'profile' })}>
          <View style={showingProfile && s.highlight}>
            <MaterialCommunityIcons name={showingProfile ? 'account' : 'account-outline'} size={24} color={showingProfile ? blue : gray} />
          </View>
          <Text style={showingProfile ? s.selected : s.muted}>Tài khoản</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 12,
    padding: 14, borderRadius: 12, backgroundColor: '#e1f7ed' },
  noticeTitle: { fontWeight: '600', color: '#086344' },
  switch: { width: 50, padding: 2, borderRadius: 20 },
  thumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: 'white', elevation: 3 },
  page: { flex: 1, backgroundColor: 'white' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 68, gap: 4,
    borderBottomWidth: 1, borderColor: '#dce0e6' },
  logo: { width: 34, height: 34, marginRight: 3 },
  heading: { fontSize: 20, fontWeight: '700', color: colors.navy, flex: 1 },
  main: { flex: 1, backgroundColor: colors.canvas },
  shift: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 16,
    margin: 16, marginBottom: 0, backgroundColor: colors.navy, borderRadius: 18 },
  title: { fontSize: 18, fontWeight: '700', color: 'white' },
  shiftStatus: { color: '#d6e5fa', fontSize: 13, flexShrink: 1 },
  settings: { color: colors.cyan, textDecorationLine: 'underline' },
  row: { flexDirection: 'row', alignItems: 'center' },
  dot: { height: 7, width: 7, borderRadius: 4, marginRight: 6 },
  selected: { color: blue, fontSize: 13, fontWeight: '500' },
  muted: { color: gray, fontSize: 12.5, flexShrink: 1 },
  filters: { paddingHorizontal: 16, paddingVertical: 15, gap: 8 },
  filter: { borderRadius: 20, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '500' },
  message: { textAlign: 'center', alignItems: 'center', padding: 12 },
  link: { color: blue, fontWeight: '500' },
  count: { position: 'absolute', left: 21, top: -6, minWidth: 18, lineHeight: 18, borderRadius: 10,
    backgroundColor: '#e8494e', color: 'white', textAlign: 'center', fontSize: 12 },
  nav: { borderTopWidth: 1, borderColor: '#dde0e4', flexDirection: 'row', minHeight: 69 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 10, gap: 7 },
  highlight: { width: 64, height: 30, borderRadius: 20, backgroundColor: '#edf4ff',
    alignItems: 'center', justifyContent: 'center', marginBottom: -4 },
});
