export const APP_NAME = 'PulseIQ';
export const APP_VERSION = '1.0.0';

export const STORAGE_KEYS = {
  AUTH_TOKEN: '@pulseiq/auth_token',
  USER: '@pulseiq/user',
  THEME: '@pulseiq/theme',
  ONBOARDING_COMPLETED: '@pulseiq/onboarding_completed',
  BIOMETRIC_ENABLED: '@pulseiq/biometric_enabled',
} as const;

export const API_TIMEOUT = 15000;

// Cold upstream computes (e.g. /api/sentiment) can take ~18s before the
// backend cache is warm, so slow endpoints need a higher budget than API_TIMEOUT.
export const SLOW_API_TIMEOUT = 30000;

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PER_PAGE: 20,
} as const;

export const CACHE_KEYS = {
  EVENTS: '@pulseiq/events_cache',
  SENTIMENT: '@pulseiq/sentiment_cache',
  MARKET_INDICES: '@pulseiq/market_indices_cache',
} as const;

export const TOKEN_REFRESH_BUFFER = 5 * 60 * 1000; // 5 minutes before expiry

export const ANIMATION_DURATION = {
  fast: 150,
  normal: 300,
  slow: 500,
} as const;
