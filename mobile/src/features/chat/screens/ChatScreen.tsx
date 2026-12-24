import Feather from '@expo/vector-icons/Feather';
import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/components/colors';
import { CHAT_TEXT_MAX } from '@/config/constants';
import { MessageRow } from '../components/MessageRow';
import { useChat, useInbox } from '../hooks/useChat';

const suggestions = ['📍 Đã đến trạm', '🔧 Đang sửa chữa', '📸 Đã gửi ảnh', '✅ Đã xong, chờ duyệt', '🚨 Cần hỗ trợ'];
type Props = { uid: string; online: boolean; back: () => void };

function Notice({ text, retry }: { text?: string; retry?: () => void }) {
  return <View style={s.center}>
    {text ? <Text style={s.notice}>{text}</Text> : <ActivityIndicator color={colors.blue} />}
    {retry && <Pressable onPress={retry} accessibilityRole="button" style={s.action}>
      <Text style={s.link}>Thử lại</Text>
    </Pressable>}
  </View>;
}

export function ChatScreen({ uid, online, back }: Props) {
  const { rows, failed, retry } = useInbox(uid);
  const [selected, setSelected] = useState<string>();
  const [choosing, setChoosing] = useState(false);
  const multiple = !!rows && rows.length > 1;
  const dispatcher = selected && rows?.includes(selected) ? selected : rows?.length === 1 ? rows[0] : undefined;
  const open = dispatcher && !choosing && !failed;
  return <SafeAreaView style={s.page}>
    <StatusBar style="dark" />
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={back} style={s.icon}>
        <Feather name="arrow-left" size={23} color={colors.muted} />
      </Pressable>
      {open && <View style={s.avatar}><Text style={s.link}>ĐP</Text></View>}
      <View style={s.fill}>
        <Text accessibilityRole="header" style={s.title}>{open ? 'Điều phối viên' : 'Trò chuyện'}</Text>
        {open && <Text style={s.subtitle} numberOfLines={1}>{multiple ? dispatcher : 'Tin nhắn riêng'}</Text>}
      </View>
      {open && multiple && <Pressable onPress={() => setChoosing(true)} style={s.icon}
        accessibilityLabel="Đổi cuộc trò chuyện" accessibilityRole="button">
        <Feather name="list" size={22} color={colors.blue} />
      </Pressable>}
    </View>
    {!online && <Text style={s.warning}>Ngoại tuyến • Kết nối mạng để gửi và nhận tin nhắn.</Text>}
    {failed ? <Notice text="Không tải được cuộc trò chuyện." retry={retry} />
      : !rows ? <Notice />
      : !rows.length ? <Notice text="Cuộc trò chuyện sẽ xuất hiện khi điều phối viên nhắn cho bạn." />
      : open ? <Conversation key={dispatcher} uid={uid} dispatcher={dispatcher} online={online} />
      : <FlatList data={rows} keyExtractor={id => id} renderItem={({ item }) =>
        <Pressable style={s.header} onPress={() => { setSelected(item); setChoosing(false); }}>
          <View style={s.avatar}><Text style={s.link}>ĐP</Text></View>
          <View style={s.fill}><Text style={s.title}>Điều phối viên</Text><Text style={s.subtitle}>{item}</Text></View>
          <Feather name="chevron-right" size={20} color={colors.muted} />
        </Pressable>} />}
  </SafeAreaView>;
}

function Conversation({ uid, dispatcher, online }: Omit<Props, 'back'> & { dispatcher: string }) {
  const chat = useChat(uid, dispatcher, online);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const list = useRef<FlatList>(null);
  return <KeyboardAvoidingView style={s.fill} behavior="padding">
    {chat.failed ? <Notice text="Không tải được tin nhắn." retry={chat.retry} />
      : !chat.rows ? <Notice />
      : !chat.rows.length ? <Notice text="Chưa có tin nhắn." />
      : <FlatList inverted ref={list} style={s.fill} contentContainerStyle={s.history}
          data={chat.rows} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          renderItem={({ item, index }) => <MessageRow message={item} previous={chat.rows?.[index + 1]} />} />}
    {!!chat.unsent && <View style={s.composer}>
      <Text accessibilityRole="alert" numberOfLines={2} style={[s.fill, s.warning]}>Chưa gửi được “{chat.unsent}”</Text>
      <Pressable accessibilityRole="button" style={s.action} disabled={!chat.ready} onPress={chat.send}>
        <Text style={s.link}>Gửi lại</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Bỏ tin nhắn lỗi" onPress={chat.discard} style={s.icon}>
        <Feather name="x" size={20} color={colors.muted} />
      </Pressable>
    </View>}
    <View style={s.border}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}
        keyboardShouldPersistTaps="always">
        {suggestions.map(label => <Pressable key={label} accessibilityRole="button" style={s.chip}
          onPress={() => {
            const next = (chat.draft.trimEnd() + ' ' + label).trimStart();
            if (next.length <= CHAT_TEXT_MAX) chat.setDraft(next);
            input.current?.focus();
          }}><Text style={s.small}>{label}</Text></Pressable>)}
      </ScrollView>
    </View>
    <View style={[s.border, s.composer]}>
      <TextInput ref={input} multiline maxLength={CHAT_TEXT_MAX} placeholder="Nhập tin nhắn..."
        placeholderTextColor="#697383" style={s.input} value={chat.draft} onChangeText={chat.setDraft}
        accessibilityLabel="Tin nhắn" />
      <Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Gửi tin nhắn"
        disabled={!chat.canSend} accessibilityState={{ disabled: !chat.canSend }}
        onPress={() => { list.current?.scrollToOffset({ offset: 0 }); void chat.send(); }}>
        <View style={s.send}>{chat.sending ? <ActivityIndicator color="white" size="small" />
          : <Feather name="send" size={18} color="white" />}</View>
      </Pressable>
    </View>
  </KeyboardAvoidingView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: 'white' },
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 68, paddingHorizontal: 8,
    borderBottomWidth: 1, borderColor: '#dce0e6' },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#e8f0ff', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, color: colors.navy, fontWeight: '700' },
  subtitle: { fontSize: 12, color: colors.muted, marginTop: 2 },
  icon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  notice: { color: colors.muted, textAlign: 'center', lineHeight: 21 },
  action: { padding: 14 },
  link: { fontWeight: '600', color: colors.blue, fontSize: 16 },
  warning: { color: '#993315', backgroundColor: '#fff3ed', textAlign: 'center', padding: 8 },
  history: { paddingHorizontal: 16, paddingVertical: 4, flexGrow: 1, justifyContent: 'flex-end' },
  border: { borderTopWidth: 1, borderColor: '#dce0e6' },
  chips: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip: { borderWidth: 1, borderColor: '#dce0e6', borderRadius: 16, paddingHorizontal: 8,
    paddingVertical: 4, backgroundColor: '#f3f5f8' },
  small: { fontSize: 11, color: colors.navy },
  composer: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 10, paddingVertical: 5, gap: 6 },
  input: { flex: 1, minHeight: 39, maxHeight: 118, paddingHorizontal: 13, paddingVertical: 7,
    borderRadius: 21, borderColor: '#b7bfca', borderWidth: 1, fontSize: 15, color: colors.navy },
  send: { backgroundColor: colors.blue, borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
