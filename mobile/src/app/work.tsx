import { router, useLocalSearchParams } from 'expo-router';
import { Button, Text, View } from 'react-native';
import { TicketDetailScreen, useTicket } from '@/features/tickets';
import { CameraScreen } from '@/features/reporting';

export default function Work() {
  const { id, camera } = useLocalSearchParams<{ id: string; camera?: string }>();
  const { work, queue, error, loading, retry } = useTicket(id);
  if (error || !work || !queue) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 }}>
      <Text>{error || (loading ? 'Đang tải phiếu…' : 'Không tìm thấy phiếu.')}</Text>
      {!!error && <Button title="Thử lại" onPress={retry} />}
      <Button title="Quay lại" onPress={() => router.dismissTo('/')} />
    </View>
  );
  if (camera && queue.working) return <CameraScreen work={work} queue={queue} />;
  return <TicketDetailScreen work={work} queue={queue} />;
}
