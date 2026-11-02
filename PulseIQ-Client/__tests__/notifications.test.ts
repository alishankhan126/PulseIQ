import notifee from '@notifee/react-native';

const mockStore = new Map<string, string>();

jest.mock('@utils/storage', () => ({
  saveItem: jest.fn(async (key: string, value: unknown) => {
    mockStore.set(key, JSON.stringify(value));
  }),
  loadItem: jest.fn(async (key: string) => {
    const raw = mockStore.get(key);
    return raw ? JSON.parse(raw) : null;
  }),
  removeItem: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

import {
  maybeNotifyTodayEarnings,
  getNotificationSettings,
  updateNotificationSettings,
  requestNotificationPermission,
  hasNotificationPermission,
} from '@services/notifications';
import { isBiometricAvailable, promptBiometric } from '@services/biometrics';

const today = new Date().toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

const earningsEvent = (ticker: string, date: string) => ({
  type: 'earnings',
  date,
  company: { ticker },
});

const displayNotificationMock = notifee.displayNotification as jest.Mock;

describe('maybeNotifyTodayEarnings', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.clearAllMocks();
  });

  it('fires a notification when a watchlist ticker reports earnings today', async () => {
    const fired = await maybeNotifyTodayEarnings(
      [earningsEvent('AAPL', today)],
      ['AAPL'],
      { earnings: true },
    );

    expect(fired).toBe(true);
    expect(displayNotificationMock).toHaveBeenCalledTimes(1);
    expect(displayNotificationMock.mock.calls[0][0].title).toBe('Earnings today');
    expect(displayNotificationMock.mock.calls[0][0].body).toContain('AAPL');
  });

  it('fires at most once per day', async () => {
    const events = [earningsEvent('AAPL', today)];
    expect(await maybeNotifyTodayEarnings(events, ['AAPL'], { earnings: true })).toBe(true);

    const second = await maybeNotifyTodayEarnings(events, ['AAPL'], { earnings: true });
    expect(second).toBe(false);
    expect(displayNotificationMock).toHaveBeenCalledTimes(1);
  });

  it('respects the account alert preference (earnings: false)', async () => {
    const fired = await maybeNotifyTodayEarnings(
      [earningsEvent('AAPL', today)],
      ['AAPL'],
      { earnings: false },
    );

    expect(fired).toBe(false);
    expect(displayNotificationMock).not.toHaveBeenCalled();
  });

  it('respects the local notification settings', async () => {
    await updateNotificationSettings({ earnings: false, price: true, news: false });

    const fired = await maybeNotifyTodayEarnings(
      [earningsEvent('AAPL', today)],
      ['AAPL'],
      { earnings: true },
    );

    expect(fired).toBe(false);
    expect(displayNotificationMock).not.toHaveBeenCalled();
  });

  it('ignores earnings events for tickers outside the watchlist', async () => {
    const fired = await maybeNotifyTodayEarnings(
      [earningsEvent('TSLA', today)],
      ['AAPL'],
      { earnings: true },
    );

    expect(fired).toBe(false);
    expect(displayNotificationMock).not.toHaveBeenCalled();
  });

  it('ignores earnings events dated any day other than today', async () => {
    const fired = await maybeNotifyTodayEarnings(
      [earningsEvent('AAPL', yesterday)],
      ['AAPL'],
      { earnings: true },
    );

    expect(fired).toBe(false);
    expect(displayNotificationMock).not.toHaveBeenCalled();
  });

  it('ignores non-earnings events', async () => {
    const fired = await maybeNotifyTodayEarnings(
      [{ type: 'ipo', date: today, company: { ticker: 'AAPL' } }],
      ['AAPL'],
      { earnings: true },
    );

    expect(fired).toBe(false);
    expect(displayNotificationMock).not.toHaveBeenCalled();
  });

  it('does nothing with an empty watchlist', async () => {
    const fired = await maybeNotifyTodayEarnings(
      [earningsEvent('AAPL', today)],
      [],
      { earnings: true },
    );

    expect(fired).toBe(false);
    expect(displayNotificationMock).not.toHaveBeenCalled();
  });
});

describe('notification settings & permission', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.clearAllMocks();
  });

  it('returns defaults when nothing is stored', async () => {
    await expect(getNotificationSettings()).resolves.toEqual({
      earnings: true,
      price: true,
      news: false,
    });
  });

  it('persists updated settings', async () => {
    await updateNotificationSettings({ earnings: false, price: false, news: true });
    await expect(getNotificationSettings()).resolves.toEqual({
      earnings: false,
      price: false,
      news: true,
    });
  });

  it('reports permission from the OS', async () => {
    await expect(requestNotificationPermission()).resolves.toBe(true);
    await expect(hasNotificationPermission()).resolves.toBe(true);
  });
});

describe('biometrics service', () => {
  it('reports sensor availability from the native module', async () => {
    await expect(isBiometricAvailable()).resolves.toBe(true);
  });

  it('resolves true when the user authenticates', async () => {
    await expect(promptBiometric('Unlock PulseIQ')).resolves.toBe(true);
  });
});
