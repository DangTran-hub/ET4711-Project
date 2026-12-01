import * as Notifications from 'expo-notifications';
import type { User } from 'firebase/auth';
import { Platform } from 'react-native';

import { apiUrl, auth } from '@/firebase';

export async function registerPush(user: User) {
  if (Platform.OS !== 'android') throw new Error('This notification test requires Android.');

  await Notifications.setNotificationChannelAsync('field-service', {
    name: 'Field Service',
    importance: Notifications.AndroidImportance.HIGH,
  });
  const permissions = await Notifications.requestPermissionsAsync();
  if (!permissions.granted) throw new Error('Notification permission was not granted.');

  let deviceToken;
  try {
    deviceToken = await Notifications.getDevicePushTokenAsync();
  } catch {
    throw new Error('Unable to get an FCM token. Check the Android build and its Firebase push-test configuration.');
  }
  if (typeof deviceToken.data !== 'string') throw new Error('The device did not return an FCM registration token.');

  const idToken = await user.getIdToken();
  if (auth.currentUser !== user) return;
  const result = await fetch(`${apiUrl}/devices/token`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fcmToken: deviceToken.data }),
  });
  if (result.status !== 204) throw new Error('The local API could not register this device.');
}
