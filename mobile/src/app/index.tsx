import { FirebaseError } from 'firebase/app';
import { getIdTokenResult, onIdTokenChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { auth, db } from '@/firebase';
import { registerPush } from '@/push';

export default function HomeScreen() {
  const [name, setName] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [pushStatus, setPushStatus] = useState('');

  useEffect(() => {
    let check = 0;
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      const current = ++check;
      if (!user) {
        setName(null);
        setChecking(false);
        setSubmitting(false);
        setPushStatus('');
        return;
      }

      setChecking(true);
      try {
        const { claims } = await getIdTokenResult(user);
        if (current !== check) return;
        if (claims.role !== 'TECHNICIAN') {
          setMessage('Access denied. Sign in with a technician account.');
          await signOut(auth);
          return;
        }

        const profile = await getDocFromServer(doc(db, 'users', user.uid));
        if (current !== check) return;
        setName(profile.data()?.displayName ?? 'Technician');
      } catch (error) {
        if (current !== check) return;
        setMessage(error instanceof FirebaseError && error.code === 'permission-denied'
          ? 'Access denied. This account is inactive.'
          : 'Unable to verify your session. Try signing in again.');
        if (error instanceof FirebaseError && error.code === 'permission-denied') {
          await signOut(auth);
        } else {
          setName(null);
        }
      } finally {
        if (current === check) {
          setChecking(false);
          setSubmitting(false);
        }
      }
    });
    return () => { ++check; unsubscribe(); };
  }, []);

  async function handleSignIn() {
    setMessage('');
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setMessage('Unable to sign in. Check your credentials and connection.');
      setSubmitting(false);
    } finally {
      setPassword('');
    }
  }

  async function handlePushRegistration() {
    const user = auth.currentUser;
    if (!user) return;
    setRegistering(true);
    try {
      await registerPush(user);
      if (auth.currentUser === user) setPushStatus('Device registered for notifications.');
    } catch (error) {
      if (auth.currentUser === user) {
        setPushStatus(error instanceof Error ? error.message : 'Could not register this device.');
      }
    } finally {
      setRegistering(false);
    }
  }

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.label}>Field Service</Text>
        <Text style={styles.heading}>{name && !checking ? 'Technician workspace' : 'Technician sign-in'}</Text>
        {checking ? <Text accessibilityLiveRegion="polite">Verifying session…</Text> : name ? (
          <>
            <Text>Signed in as {name}.</Text>
            <Button title={registering ? 'Registering…' : 'Enable notifications'} disabled={registering} onPress={handlePushRegistration} />
            {pushStatus ? <Text accessibilityLiveRegion="polite">{pushStatus}</Text> : null}
            <Button title="Sign out" onPress={() => { setMessage(''); void signOut(auth); }} />
          </>
        ) : (
          <>
            <TextInput accessibilityLabel="Email" placeholder="Email" value={email} onChangeText={setEmail}
              autoCapitalize="none" autoComplete="email" keyboardType="email-address" style={styles.input} />
            <TextInput accessibilityLabel="Password" placeholder="Password" value={password}
              onChangeText={setPassword} autoComplete="current-password" secureTextEntry style={styles.input} />
            {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
            <Button title={submitting ? 'Signing in…' : 'Sign in'}
              disabled={submitting || !email.trim() || !password} onPress={handleSignIn} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#eff4fb', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 440, backgroundColor: '#fff', padding: 24, borderRadius: 16, gap: 16 },
  label: { color: '#405571', fontWeight: '600' },
  heading: { color: '#142137', fontSize: 27, fontWeight: '700' },
  input: { color: '#142137', borderColor: '#8292a6', borderWidth: 1, borderRadius: 7, padding: 12 },
  error: { color: '#a11f32' },
});
