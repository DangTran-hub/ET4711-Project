import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/components/colors';
import type { Message } from '../services/chatService';

const two = (value: number) => String(value).padStart(2, '0');

export function MessageRow({ message, previous }: { message: Message; previous?: Message }) {
  const { mine, text, time, pending } = message;
  const clock = two(time.getHours()) + ':' + two(time.getMinutes());
  const day = time.toDateString() === new Date().toDateString() ? 'Hôm nay'
    : two(time.getDate()) + '/' + two(time.getMonth() + 1) + '/' + time.getFullYear();
  return <View collapsable={false}>
    {previous?.time.toDateString() !== time.toDateString() && (
      <View style={s.date}>
        <View style={s.line} /><Text style={s.time}>{day} • {clock}</Text><View style={s.line} />
      </View>
    )}
    <View style={[s.row, mine && s.right]}>
      <View style={[s.bubble, mine && s.blue]}>
        <Text selectable style={[s.text, mine && s.white]}>{text}</Text>
      </View>
      <Text style={s.time}>{pending ? 'Đang gửi' : clock}</Text>
    </View>
  </View>;
}

const s = StyleSheet.create({
  date: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  line: { height: 1, flex: 1, backgroundColor: '#dce0e6' },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginVertical: 6 },
  right: { flexDirection: 'row-reverse' },
  bubble: { maxWidth: '86%', flexShrink: 1, paddingHorizontal: 10, paddingVertical: 7,
    borderRadius: 13, backgroundColor: '#f1f4f7' },
  blue: { backgroundColor: colors.blue },
  text: { color: colors.navy, fontSize: 13, lineHeight: 17 },
  white: { color: 'white' },
  time: { fontSize: 11, color: '#647081', marginBottom: 6 },
});
