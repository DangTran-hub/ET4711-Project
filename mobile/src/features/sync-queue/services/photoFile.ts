import { File, Paths } from 'expo-file-system';
import { sha256 } from '@/utils/hash';
import type { Photo } from './queue';

export async function readPhoto(path: string, photo: Photo): Promise<Blob> {
  const original = new File(path);
  const file = original.exists ? original : new File(Paths.document, original.name);
  const invalid = Object.assign(Error(), { code: 'PHOTO_HASH_MISMATCH' });
  if (!file.exists) throw Object.assign(Error(), { code: 'PHOTO_NOT_FOUND' });
  if (file.size !== photo.sizeBytes || await sha256(await file.arrayBuffer()) !== photo.sha256) throw invalid;

  // Android's native Blob handler resolves encoded file URIs. Expo fetch can
  // instead return a text 404 body for a valid file inside an Expo Go sandbox.
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', file.uri);
    request.responseType = 'blob';
    request.onload = () => {
      const blob = request.response;
      if (blob instanceof Blob && blob.size === photo.sizeBytes) resolve(blob);
      else reject(invalid);
    };
    request.onerror = () => reject(Object.assign(Error(), { code: 'PHOTO_NOT_FOUND' }));
    request.send();
  });
}
