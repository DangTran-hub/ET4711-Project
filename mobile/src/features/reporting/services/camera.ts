import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { PHOTO_MAX_BYTES } from '@/config/constants';
import { sha256 } from '@/utils/hash';
import type { Reading } from '@/lib/location';
import { savePhoto, type Work, type Phase } from '@/features/sync-queue';

export { CameraView, useCameraPermissions };
export type Shot = Reading & { uri: string; ratio: number; phase: Phase; capturedAt: string };

export async function shoot(camera: CameraView, fix: Reading, phase: Phase): Promise<Shot> {
  const capturedAt = new Date().toISOString();
  const image = await camera.takePictureAsync({ quality: 0.95 });
  return { ...fix, phase, capturedAt, uri: image.uri, ratio: image.width / image.height };
}

export async function persist(work: Work, shot: Shot, surface: React.ComponentRef<typeof View>) {
  const uri = await captureRef(surface, { format: 'jpg', quality: 0.93, result: 'tmpfile' });
  const photoId = randomUUID();
  const file = new File(Paths.document, photoId + '.jpg');
  await new File(uri).move(file);
  try {
    const sizeBytes = file.size;
    if (!sizeBytes || sizeBytes > PHOTO_MAX_BYTES) throw Error();
    let deviceId = await AsyncStorage.getItem('deviceId');
    if (!deviceId) {
      deviceId = randomUUID();
      await AsyncStorage.setItem('deviceId', deviceId);
    }
    const { phase, location, heading, accuracy, capturedAt, mockLocationDetected } = shot;
    savePhoto(work, file.uri, { photoId, phase, location, heading, accuracy, capturedAt, mockLocationDetected,
      sizeBytes, deviceId, source: 'IN_APP_CAMERA', sha256: await sha256(await file.arrayBuffer()) });
  } catch (error) {
    if (file.exists) await file.delete();
    throw error;
  }
}
