import { unregisterDevice } from './notifications';
import { FirebaseError } from 'firebase/app';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getFirebase } from '@/lib/firebase';

export class LoginError extends Error {
  name = 'LoginError';
}

export async function login(email: string, password: string) {
  const client = getFirebase();
  if (!client) throw new LoginError('Ứng dụng chưa được cấu hình Firebase.');
  const { auth, db } = client;
  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    const { claims } = await user.getIdTokenResult();
    if (claims.role !== 'TECHNICIAN') {
      throw new LoginError('Chỉ kỹ thuật viên mới có thể đăng nhập.');
    }
    const profile = (await getDoc(doc(db, 'users', user.uid))).data();
    if (profile?.isActive !== true) {
      throw new LoginError('Tài khoản chưa được kích hoạt.');
    }
    return {
      uid: user.uid,
      displayName: typeof profile.displayName === 'string' ? profile.displayName.trim() : '',
      email: typeof profile.email === 'string' ? profile.email : email,
    };
  } catch (error) {
    if (auth.currentUser) await signOut(auth);
    if (error instanceof FirebaseError) {
      switch (error.code) {
        case 'auth/invalid-email':
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
          throw new LoginError('Email hoặc mật khẩu không đúng.');
        case 'permission-denied':
        case 'auth/user-disabled':
          throw new LoginError('Tài khoản không có quyền truy cập.');
        case 'auth/too-many-requests':
          throw new LoginError('Quá nhiều lần thử. Vui lòng thử lại sau.');
      }
    }
    throw error;
  }
}

export async function logout() {
  const client = getFirebase();
  if (client) {
    await signOut(client.auth);
    void unregisterDevice().catch(() => console.warn('FCM unregister failed'));
  }
}
