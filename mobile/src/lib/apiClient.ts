import Constants from 'expo-constants';
import { apiUrl } from '@/config/apiUrl';
import { getFirebase } from './firebase';

export function post(uid: string, path: string, data: object) {
  return request('POST', uid, path, data);
}

export function put(uid: string, path: string, data: object) {
  return request('PUT', uid, path, data);
}

async function request(method: 'POST' | 'PUT', uid: string, path: string, data: object, refresh = false): Promise<Response> {
  const user = getFirebase()?.auth.currentUser;
  const base = apiUrl(process.env.EXPO_PUBLIC_API_URL, __DEV__ ? Constants.expoConfig?.hostUri : undefined);
  if (!base) throw Object.assign(Error(), { code: 'NETWORK' });
  if (!user || user.uid !== uid) throw Object.assign(Error(), { code: 'UNAUTHENTICATED' });
  const token = await user.getIdToken(refresh);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  let result: Response;
  try {
    result = await fetch(base + path, {
      method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(data), signal: controller.signal,
    });
  } catch {
    throw Object.assign(Error(), { code: 'NETWORK' });
  } finally {
    clearTimeout(timer);
  }
  if (result.status === 401 && !refresh) return request(method, uid, path, data, true);
  if (!result.ok) {
    const body = await result.json().catch(() => null);
    throw Object.assign(Error(), { status: result.status, code: body?.error?.code ?? 'INTERNAL',
      retryAfter: result.headers.get('Retry-After') });
  }
  return result;
}
