import { type ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { Image } from 'expo-image';
import { colors } from '@/components/colors';
import { LoginIcon } from '../components/LoginIcon';
import { useLogin } from '../hooks/useLogin';

export function LoginScreen({ session }: { session: ReturnType<typeof useLogin> }) {
  const { width } = useWindowDimensions();
  const styles = makeStyles(Math.min(width, 460) / 420);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [visible, setVisible] = useState(false);
  const { email, setEmail, password, setPassword, busy, error, submit } = session;
  const iconSize = styles.icon.width;

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          <View style={styles.brand}>
            <Image source={require('../../../../assets/logo.png')} contentFit="contain"
              accessibilityLabel="TrạmLink · Hệ thống điều phối & nghiệm thu bảo trì" style={styles.logo} />
          </View>
          <Text accessibilityRole="header" style={styles.heading}>Đăng nhập</Text>
          <Text style={styles.description}>Dành cho kỹ thuật viên bảo trì</Text>
          <Text style={styles.caption}>Email</Text>
          <View style={styles.field}>
            <LoginIcon name="mail" size={iconSize} />
            <TextInput
              accessibilityLabel="Email"
              placeholder="kythuat@tramlink.vn"
              placeholderTextColor="#505969"
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="next"
              onSubmitEditing={() => passwordInput.current?.focus()}
              editable={!busy}
              value={email}
              onChangeText={setEmail}
            />
          </View>
          <Text style={styles.caption}>Mật khẩu</Text>
          <View style={styles.field}>
            <LoginIcon name="lock" size={iconSize} />
            <TextInput
              ref={passwordInput}
              accessibilityLabel="Mật khẩu"
              placeholder="Nhập mật khẩu"
              placeholderTextColor="#505969"
              style={styles.input}
              autoCapitalize="none"
              autoComplete="current-password"
              secureTextEntry={!visible}
              returnKeyType="done"
              onSubmitEditing={submit}
              editable={!busy}
              value={password}
              onChangeText={setPassword}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onPress={() => setVisible(!visible)}
              style={styles.toggle}>
              <LoginIcon name={visible ? 'visible' : 'hidden'} size={iconSize} />
            </Pressable>
          </View>
          <View style={styles.feedback}>
            {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={submit}
            style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
            {busy ? <ActivityIndicator color="white" /> : (
              <Text style={styles.label}>Đăng nhập</Text>
            )}
          </Pressable>
          <View style={styles.notice}>
            <LoginIcon name="info" size={styles.info.width} />
            <Text style={styles.note}>Lần đầu đăng nhập cần kết nối mạng</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(s: number) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.navy },
    content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
    form: { width: 388 * s, backgroundColor: 'white', paddingHorizontal: 24 * s,
      borderRadius: 24, paddingBottom: 26, overflow: 'hidden' },
    brand: { backgroundColor: '#f3f9ff', paddingVertical: 32 * s, marginHorizontal: -24 * s,
      borderBottomWidth: 1, borderColor: colors.line, alignItems: 'center' },
    logo: { width: 310 * s, aspectRatio: 734 / 219 },
    heading: { fontSize: 28, fontWeight: '700', letterSpacing: -0.7, color: colors.navy, marginTop: 24 },
    description: { color: colors.muted, marginTop: 4, fontSize: 15, marginBottom: 6 },
    caption: { color: colors.navy, fontWeight: '600', marginTop: 18, marginBottom: 7 },
    field: { minHeight: 54, borderWidth: 1, borderColor: '#c8d4e5', borderRadius: 13,
      flexDirection: 'row', alignItems: 'center', paddingLeft: 14 },
    icon: { width: 21 },
    input: { flex: 1, color: colors.navy, paddingHorizontal: 12, fontSize: 16, minHeight: 50 },
    toggle: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    feedback: { minHeight: 24, justifyContent: 'center' },
    error: { color: '#b42318', paddingVertical: 8, fontSize: 15 },
    button: { backgroundColor: colors.blue, borderRadius: 13, minHeight: 54,
      alignItems: 'center', justifyContent: 'center' },
    label: { color: 'white', fontSize: 17, fontWeight: '700' },
    notice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 },
    info: { width: 17 },
    note: { fontSize: 13, color: colors.muted, flexShrink: 1 },
  });
}
