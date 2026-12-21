import { useState } from 'react';
import { login, LoginError, logout } from '../services/authService';

export function useLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (busy) return;
    if (!signedIn && (!email.trim() || !password)) {
      setError('Vui lòng nhập email và mật khẩu.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (signedIn) await logout();
      else await login(email.trim(), password);
      setSignedIn(!signedIn);
      setPassword('');
    } catch (cause) {
      setError(cause instanceof LoginError
        ? cause.message : 'Không thể kết nối. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return { email, setEmail, password, setPassword, busy, signedIn, error, submit };
}
