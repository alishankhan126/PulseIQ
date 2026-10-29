import { Platform, Alert, PermissionsAndroid } from 'react-native';
import { saveItem, loadItem } from '@utils/storage';

const NOTIFICATION_SETTINGS_KEY = '@pulseiq/notification_settings';

type NotificationType = 'earnings' | 'price' | 'news';

export type NotificationSettings = Record<NotificationType, boolean>;

const DEFAULT_SETTINGS: NotificationSettings = {
  earnings: true,
  price: true,
  news: false,
};

export const getNotificationSettings = async (): Promise<NotificationSettings> => {
  const stored = await loadItem<NotificationSettings>(NOTIFICATION_SETTINGS_KEY);
  return stored ?? DEFAULT_SETTINGS;
};

export const updateNotificationSettings = async (settings: NotificationSettings): Promise<void> => {
  await saveItem(NOTIFICATION_SETTINGS_KEY, settings);
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        'android.permission.POST_NOTIFICATIONS' as any,
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }
  return true;
};

export const showLocalNotification = (title: string, body: string) => {
  Alert.alert(title, body);
};
