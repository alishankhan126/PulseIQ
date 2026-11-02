import notifee, { AndroidImportance, AuthorizationStatus } from '@notifee/react-native';
import { saveItem, loadItem } from '@utils/storage';

const NOTIFICATION_SETTINGS_KEY = '@pulseiq/notification_settings';
const LAST_EARNINGS_NOTIFY_KEY = '@pulseiq/last_earnings_notify';
const CHANNEL_ID = 'pulseiq-alerts';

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

/** Real OS notification permission (Android 13+ POST_NOTIFICATIONS / iOS provisional). */
export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    const status = await notifee.requestPermission();
    return status.authorizationStatus !== AuthorizationStatus.DENIED;
  } catch {
    return false;
  }
};

/** True when the OS currently allows notifications to be displayed. */
export const hasNotificationPermission = async (): Promise<boolean> => {
  try {
    const settings = await notifee.getNotificationSettings();
    return settings.authorizationStatus === AuthorizationStatus.AUTHORIZED;
  } catch {
    return false;
  }
};

/** Displays a real notification in the OS tray (was Alert.alert — a modal, not a notification). */
export const showLocalNotification = async (title: string, body: string): Promise<void> => {
  try {
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: 'Market alerts',
      importance: AndroidImportance.HIGH,
    });
    await notifee.displayNotification({
      title,
      body,
      android: { channelId: CHANNEL_ID, pressAction: { id: 'default' } },
      ios: { sound: 'default' },
    });
  } catch {
    // Permission denied or native module unavailable — never crash the caller.
  }
};

interface EarningsEventLike {
  type: string;
  date: string;
  company?: { ticker?: string | null } | null;
}

/**
 * Fires at most one local notification per day when a watchlist ticker has an
 * earnings event dated today. Respects both the local notification settings
 * and the account's `earnings` alert preference.
 *
 * Returns true when a notification was displayed (used by tests).
 */
export const maybeNotifyTodayEarnings = async (
  events: EarningsEventLike[],
  watchlist: string[],
  alertPreferences: { earnings?: boolean } | undefined,
): Promise<boolean> => {
  if (alertPreferences?.earnings === false) return false;

  const settings = await getNotificationSettings();
  if (!settings.earnings) return false;
  if (watchlist.length === 0 || events.length === 0) return false;
  if (!(await hasNotificationPermission())) return false;

  const today = new Date().toISOString().slice(0, 10);
  const lastFired = await loadItem<string>(LAST_EARNINGS_NOTIFY_KEY);
  if (lastFired === today) return false;

  const watch = new Set(watchlist.map(t => t.toUpperCase()));
  const hits = events.filter(
    event =>
      event.type === 'earnings' &&
      String(event.date ?? '').slice(0, 10) === today &&
      event.company?.ticker &&
      watch.has(String(event.company.ticker).toUpperCase()),
  );
  if (hits.length === 0) return false;

  await saveItem(LAST_EARNINGS_NOTIFY_KEY, today);
  const tickers = hits.map(h => String(h.company?.ticker)).join(', ');
  await showLocalNotification(
    'Earnings today',
    `${tickers} ${hits.length === 1 ? 'reports' : 'report'} results today — open PulseIQ for live coverage.`,
  );
  return true;
};
