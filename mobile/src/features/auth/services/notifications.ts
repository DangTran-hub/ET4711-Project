import Constants, { ExecutionEnvironment } from 'expo-constants';
import { isDevice } from 'expo-device';
import { Platform } from 'react-native';
import { put } from '@/lib/apiClient';
import { notificationTicket } from '../notificationTicket';

const supported = Platform.OS === 'android' && isDevice &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export type PushStatus = 'DENIED' | 'FAILED' | 'REGISTERED';

export async function listenForTickets(uid: string, onTap: (id: string) => void,
  status: (value: PushStatus) => void, signal: AbortSignal) {
  if (!supported) return;
  const notifications = await import('expo-notifications');
  if (signal.aborted) return;
  notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    }),
  });
  function handle(response: import('expo-notifications').NotificationResponse) {
    const id = notificationTicket(response.notification.request.content.data);
    notifications.clearLastNotificationResponse();
    if (id) onTap(id);
  }
  const taps = notifications.addNotificationResponseReceivedListener(handle);
  const last = notifications.getLastNotificationResponse();
  if (last) handle(last);
  signal.addEventListener('abort', () => {
    taps.remove();
    notifications.setNotificationHandler(null);
  });

  await notifications.setNotificationChannelAsync('tickets', {
    name: 'Công việc', importance: notifications.AndroidImportance.HIGH,
  });
  if (signal.aborted) return;
  let permission = await notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain && !signal.aborted) {
    permission = await notifications.requestPermissionsAsync();
  }
  if (signal.aborted) return;
  if (!permission.granted) return status('DENIED');

  async function register(token: import('expo-notifications').DevicePushToken) {
    if (signal.aborted || token.type !== 'android') return;
    try {
      await put(uid, '/devices/token', { fcmToken: token.data });
      if (!signal.aborted) status('REGISTERED');
    } catch {
      if (!signal.aborted) status('FAILED');
    }
  }
  const changes = notifications.addPushTokenListener(register);
  signal.addEventListener('abort', () => changes.remove());
  await register(await notifications.getDevicePushTokenAsync());
}

export async function unregisterDevice() {
  if (!supported) return;
  const notifications = await import('expo-notifications');
  await notifications.unregisterForNotificationsAsync();
}
