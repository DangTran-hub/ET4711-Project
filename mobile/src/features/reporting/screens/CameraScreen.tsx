import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Button, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PHOTO_MAX_PER_PHASE } from '@/config/constants';
import type { Work, state } from '@/features/sync-queue';
import type { Point } from '@/utils/haversine';
import { Watermark } from '../components/Watermark';
import { useCapture } from '../hooks/useCapture';
import { CameraView } from '../services/camera';

type Props = { work: Work & { location: Point }; queue: ReturnType<typeof state> };
const phases = ['BEFORE', 'AFTER'] as const;
const labels = { BEFORE: 'TRƯỚC', AFTER: 'SAU' };

export function CameraScreen({ work, queue }: Props) {
  const { cameraRef, surfaceRef, ...c } = useCapture(work, queue);
  const { fix, now } = c.gps;
  const photos = queue.photos.filter(row => row.photo.phase === c.phase);
  const latest = photos.at(-1);
  const progress = (n: number) => n + '/' + PHOTO_MAX_PER_PHASE;
  return (
    <View style={s.page}>
      <StatusBar style="light" />
      {c.permission?.granted && <CameraView key={String(c.front)} ref={cameraRef} style={StyleSheet.absoluteFill}
        facing={c.front ? 'front' : 'back'} flash={c.flash} onCameraReady={() => c.setReady(true)}
        onMountError={() => c.setError('Không mở được camera.')} />}
      <SafeAreaView edges={['top']} style={s.top}>
        <View style={s.header}>
          <Pressable disabled={c.busy} hitSlop={10} onPress={() => router.setParams({ camera: '' })}>
            <Ionicons name="arrow-back" color="white" size={23} />
          </Pressable>
          <Text style={s.title}>Chụp ảnh nghiệm thu</Text>
          <Pressable style={s.flash} onPress={c.toggleFlash}>
            <Ionicons name={c.flash === 'on' ? 'flash' : 'flash-off'} color="white" size={20} />
            <Text style={s.white}>{{ on: 'Bật', off: 'Tắt', auto: 'Auto' }[c.flash]}</Text>
          </Pressable>
          <Pressable hitSlop={10} disabled={c.busy} onPress={c.flip}>
            <Ionicons name="camera-reverse-outline" color="white" size={25} />
          </Pressable>
        </View>
      </SafeAreaView>
      <View style={s.tabs}>
        {phases.map(p => <Pressable key={p} disabled={c.busy} onPress={() => c.setPhase(p)}
          style={[s.tab, c.phase === p && s.active]}>
          <Text style={[s.white, c.phase !== p && { opacity: 0.72 }]}>Ảnh {labels[p]} ({progress(c.count(p))})</Text>
        </Pressable>)}
      </View>
      <View style={s.center}>
        {!c.permission ? <ActivityIndicator /> : !c.permission.granted ?
          <Button title="Cấp quyền camera" onPress={() => c.permission?.canAskAgain ? c.ask() : Linking.openSettings()} />
          : c.busy ? <ActivityIndicator color="white" /> : <View style={{ transform: [{ translateY: 65 }] }}>
            <Ionicons name="scan-outline" size={58} color="#ffffffaa" />
            <Ionicons name="add" size={23} color="#ffffffaa" style={{ position: 'absolute', left: 17, top: 17 }} />
          </View>}
      </View>
      <View style={s.metadata}>
        {fix ? <Watermark fix={fix} time={new Date(now)} /> :
          <Pressable onPress={c.gps.retry} style={s.top}><Text style={s.white}>
            {c.gps.error ? 'Bật GPS và thử lại' : 'Đang tìm GPS…'}</Text></Pressable>}
        {fix && (!c.gps.inside || !c.gps.accurate) &&
          <Text style={s.white}>{!c.gps.inside ? 'Ngoài vùng cho phép' : 'GPS chưa đủ chính xác'}</Text>}
        {queue.failed?.type === 'UPLOAD_PHOTO' &&
          <Text style={s.white}>Ảnh đã lưu trên máy. Tiếp tục chụp, ứng dụng sẽ thử lại khi gửi nghiệm thu.</Text>}
        {!!c.error && <Text style={s.top}><Text style={s.white}>{c.error}</Text></Text>}
      </View>
      <SafeAreaView edges={['bottom']} style={s.bottom}>
        <View style={s.controls}>
          <Pressable style={s.thumb} disabled={c.busy} onPress={() => c.setReview(true)}>
            {latest ? <Image source={{ uri: latest.path }} style={StyleSheet.absoluteFill} /> :
              <Ionicons name="image-outline" color="white" size={25} />}
            <Text style={s.count}>{progress(photos.length)}</Text>
          </Pressable>
          <Pressable accessibilityLabel="Chụp ảnh" disabled={!c.enabled} onPress={c.capture}
            style={[s.shutter, !c.enabled && { opacity: 0.45 }]}><View style={s.inner} /></Pressable>
          <Pressable accessibilityLabel="Xem ảnh và gửi báo cáo" disabled={c.busy} style={s.grid} onPress={() => c.setReview(true)}>
            <Ionicons name="grid-outline" color="white" size={24} />
          </Pressable>
        </View>
        {c.complete ? <Button title="Xem và gửi nghiệm thu" disabled={c.busy} onPress={() => c.setReview(true)} /> :
          <Text style={s.hint}>Chụp ảnh {labels[c.phase]} {c.phase === 'BEFORE' ? 'khi' : 'khi đã'} xử lý • Không hỗ trợ chọn từ thư viện</Text>}
      </SafeAreaView>
      {c.shot && <View style={[StyleSheet.absoluteFill, s.center, s.page]}>
        <View ref={surfaceRef} collapsable={false} style={{ width: '100%', aspectRatio: c.shot.ratio }}>
          <Image style={StyleSheet.absoluteFill} source={{ uri: c.shot.uri }} fadeDuration={0}
            onLoad={() => requestAnimationFrame(() => requestAnimationFrame(c.save))}
            onError={() => c.finish('Không đọc được ảnh. Thử lại.')} />
          <View style={{ position: 'absolute', left: 12, bottom: 12 }}>
            <Watermark fix={c.shot} time={new Date(c.shot.capturedAt)} />
          </View>
        </View>
      </View>}
      <Modal visible={c.review} onRequestClose={() => c.setReview(false)} animationType="slide">
        <SafeAreaView style={s.page}>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
            <Button title="Quay lại camera" onPress={() => c.setReview(false)} />
            {phases.map(p => <View key={p} style={{ gap: 8 }}>
              <Text style={s.white}>Ảnh {labels[p]} ({progress(c.count(p))})</Text>
              {queue.photos.filter(row => row.photo.phase === p).map(row =>
                <Image key={row.path} source={{ uri: row.path }} resizeMode="contain" style={{ height: 320 }} />)}
            </View>)}
            <TextInput style={{ backgroundColor: 'white', borderRadius: 8, padding: 14 }} multiline
              value={c.note} onChangeText={c.setNote} placeholder="Ghi chú công việc, vật tư đã thay" />
            {!c.complete && <Text style={s.white}>Cần ảnh trước và sau khi xử lý.</Text>}
            {!!c.error && <Text style={s.white}>{c.error}</Text>}
            <Button title="Gửi nghiệm thu" disabled={!c.complete} onPress={c.send} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#101829' },
  top: { backgroundColor: '#101829bb' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 15, paddingHorizontal: 16, height: 60 },
  title: { color: 'white', fontSize: 18, fontWeight: '600', flex: 1 },
  white: { color: 'white', fontSize: 14 },
  flash: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  tabs: { alignSelf: 'center', flexDirection: 'row', borderRadius: 28, backgroundColor: '#101829ca',
    padding: 3, marginTop: 16, borderWidth: 1, borderColor: '#ffffff44' },
  tab: { paddingVertical: 9, paddingHorizontal: 15, borderRadius: 24 },
  active: { backgroundColor: '#2963ec' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  metadata: { padding: 16, gap: 6 },
  bottom: { backgroundColor: '#0d1629eb', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 18, gap: 14 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  thumb: { width: 60, height: 60, borderRadius: 9, borderColor: '#ffffff55', borderWidth: 1,
    overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  count: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#101829bb', color: 'white', fontSize: 12, padding: 3 },
  shutter: { borderRadius: 40, borderWidth: 5, borderColor: '#255ee8', padding: 4, backgroundColor: '#101829' },
  inner: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'white' },
  grid: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, borderColor: '#ffffff44',
    backgroundColor: '#ffffff0f', alignItems: 'center', justifyContent: 'center', marginHorizontal: 5 },
  hint: { color: '#b0bfd4', fontSize: 12, textAlign: 'center' },
});
