import { type ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { LoginIcon } from '../components/LoginIcon';
import { useLogin } from '../hooks/useLogin';

export function LoginScreen() {
  const { width } = useWindowDimensions();
  const styles = makeStyles(Math.min(width, 460) / 420);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [visible, setVisible] = useState(false);
  const { email, setEmail, password, setPassword, busy, error, signedIn, submit } = useLogin();
  const iconSize = styles.icon.width;

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          <LoginIcon name="tower" size={styles.tower.width} />
          <Text style={styles.brand}>TrạmLink</Text>
          <Text accessibilityRole="header" style={styles.heading}>
            {signedIn ? 'Đăng nhập thành công' : 'Đăng nhập Kỹ thuật viên'}
          </Text>
          {!signedIn && (
            <>
              <View style={styles.field}>
                <LoginIcon name="mail" size={iconSize} />
                <TextInput
                  accessibilityLabel="Email"
                  placeholder="Email"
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
              <View style={[styles.field, styles.password]}>
                <LoginIcon name="lock" size={iconSize} />
                <TextInput
                  ref={passwordInput}
                  accessibilityLabel="Mật khẩu"
                  placeholder="Mật khẩu"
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
            </>
          )}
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
              <Text style={styles.label}>{signedIn ? 'Đăng xuất' : 'Đăng nhập'}</Text>
            )}
          </Pressable>
          {!signedIn && (
            <View style={styles.notice}>
              <LoginIcon name="info" size={styles.info.width} />
              <Text style={styles.note}>Lần đầu đăng nhập cần kết nối mạng</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Dimensions follow the 420-point reference, capped for wider displays.
function makeStyles(s: number) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: 'white' },
    content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
    form: { width: 389 * s, paddingTop: 4 * s, left: 0.6 * s, alignItems: 'center' },
    tower: { width: 117 * s },
    brand: {
      fontSize: 56 * s, fontWeight: '900', letterSpacing: -1.3 * s,
      marginTop: 7 * s, color: 'black', includeFontPadding: false,
    },
    heading: {
      fontSize: 34 * s, fontWeight: '900', letterSpacing: -0.15 * s, color: 'black',
      marginTop: 60 * s, marginBottom: 41 * s, textAlign: 'center', includeFontPadding: false,
    },
    field: {
      width: '100%', minHeight: 62 * s, borderWidth: 1.3 * s, borderColor: '#c9d1df',
      borderRadius: 15 * s, flexDirection: 'row', alignItems: 'center', paddingLeft: 21 * s,
    },
    icon: { width: 30 * s },
    input: { flex: 1, color: 'black', paddingHorizontal: 21 * s, fontSize: 23.5 * s, fontWeight: '500', letterSpacing: -0.52 * s, minHeight: 48 },
    password: { marginTop: 23 * s },
    toggle: { width: 70 * s, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    feedback: { minHeight: 56 * s, justifyContent: 'center' },
    error: { color: '#b42318', textAlign: 'center', fontSize: 16 },
    button: {
      backgroundColor: '#0055f6', borderRadius: 15 * s, width: '100%',
      minHeight: 72 * s, alignItems: 'center', justifyContent: 'center',
    },
    label: { color: 'white', includeFontPadding: false, fontSize: 29 * s, fontWeight: '900', letterSpacing: -0.7 * s },
    notice: { flexDirection: 'row', alignItems: 'center', gap: 14 * s, marginTop: 65 * s, paddingLeft: 2 * s },
    info: { width: 26 * s },
    note: { fontSize: 21.3 * s, fontWeight: '500', letterSpacing: -0.6 * s, color: 'black', flexShrink: 1 },
  });
}
