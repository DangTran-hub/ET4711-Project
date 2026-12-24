import { useState } from 'react';
import { login, LoginError, logout } from '../services/authService';

export function useLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof login>> | null>(null);
  const [error, setError] = useState('');

  async function submit() {
    if (busy) return;
    if (!email.trim() || !password) {
      setError('Vui lòng nhập email và mật khẩu.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      setProfile(await login(email.trim(), password));
      setPassword('');
    } catch (cause) {
      setError(cause instanceof LoginError
        ? cause.message : 'Không thể kết nối. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await logout();
    setProfile(null);
  }

  return { email, setEmail, password, setPassword, busy, profile, signOut, error, submit };
}
