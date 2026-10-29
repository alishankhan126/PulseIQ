import { Platform } from 'react-native';

import { API_BASE_URL, API_KEY, APP_ENV, SENTRY_DSN } from '@env';

const getEnv = (value: string | undefined, key: string, fallback = ''): string => {
  const resolved = value ?? fallback;
  if (!resolved && __DEV__) {
    console.warn(`[ENV] Missing .env value for ${key}`);
  }
  return resolved;
};

type Environment = 'development' | 'staging' | 'production';

const isEnvironment = (value: string | undefined): value is Environment =>
  value === 'development' || value === 'staging' || value === 'production';

const resolveEnvironment = (): Environment => {
  if (isEnvironment(APP_ENV)) {
    return APP_ENV;
  }
  const fallback: Environment = __DEV__ ? 'development' : 'production';
  if (__DEV__ && APP_ENV) {
    console.warn(`[ENV] Unknown APP_ENV "${APP_ENV}" - using "${fallback}"`);
  }
  return fallback;
};

const CURRENT_ENV = resolveEnvironment();

// Local-only backend defaults (no cloud host — Agent.md §5 Phase 5): the
// Android emulator reaches the host PC via 10.0.2.2, iOS simulator and
// desktop via localhost. Physical devices must set API_BASE_URL in .env
// (`yarn set-backend-host`). Machine-specific IPs never live in code.
const platformDefaultApi = (): string =>
  Platform.OS === 'android' ? 'http://10.0.2.2:3001/api' : 'http://localhost:3001/api';

const resolveApiBaseUrl = (): string => {
  if (API_BASE_URL) {
    return API_BASE_URL;
  }
  const fallback = platformDefaultApi();
  if (CURRENT_ENV !== 'development') {
    console.error(
      `[ENV] APP_ENV=${CURRENT_ENV} has no API_BASE_URL - defaulting to ${fallback}. ` +
        'Set API_BASE_URL in .env before shipping this build.'
    );
  } else if (__DEV__) {
    console.warn(`[ENV] API_BASE_URL not set - using platform default ${fallback}`);
  }
  return fallback;
};

export const env = {
  APP_ENV: CURRENT_ENV,
  API_BASE_URL: resolveApiBaseUrl(),
  API_KEY: getEnv(API_KEY, 'API_KEY'),
  IS_DEV: CURRENT_ENV === 'development',
  IS_STAGING: CURRENT_ENV === 'staging',
  IS_PROD: CURRENT_ENV === 'production',
  SENTRY_DSN: getEnv(SENTRY_DSN, 'SENTRY_DSN'),
  APP_VERSION: '1.0.0',
  BUILD_NUMBER: 1,
} as const;
