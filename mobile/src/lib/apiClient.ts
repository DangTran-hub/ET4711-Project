import { getFirebase } from './firebase';

export async function post(uid: string, path: string, data: object, refresh = false): Promise<void> {
  const user = getFirebase()?.auth.currentUser;
  const base = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!base) throw Object.assign(Error(), { code: 'NETWORK' });
  if (!user || user.uid !== uid) throw Object.assign(Error(), { code: 'UNAUTHENTICATED' });
  const token = await user.getIdToken(refresh);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  let result: Response;
  try {
    result = await fetch((base.endsWith('/api/v1') ? base : base + '/api/v1') + path, {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(data), signal: controller.signal,
    });
  } catch {
    throw Object.assign(Error(), { code: 'NETWORK' });
  } finally {
    clearTimeout(timer);
  }
  if (result.status === 401 && !refresh) return post(uid, path, data, true);
  if (!result.ok) {
    const body = await result.json().catch(() => null);
    throw Object.assign(Error(), { status: result.status, code: body?.error?.code ?? 'INTERNAL',
      retryAfter: result.headers.get('Retry-After') });
  }
}
