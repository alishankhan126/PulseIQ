import { env } from '@config/env';

type SentryEvent = { message: string; level?: 'error' | 'warning' | 'info'; extra?: Record<string, unknown> };

const sentryQueue: SentryEvent[] = [];
let sentryEnabled = false;

export const initSentry = async () => {
  if (!env.SENTRY_DSN || env.IS_DEV) return;
  try {
    const Sentry = require('@sentry/react-native');
    Sentry.init({
      dsn: env.SENTRY_DSN,
      environment: env.APP_ENV,
      release: `pulseiq@${env.APP_VERSION}`,
      dist: String(env.BUILD_NUMBER),
      enableAutoPerformanceTracing: true,
    });
    sentryEnabled = true;
    for (const event of sentryQueue) {
      Sentry.captureMessage(event.message, { level: event.level, extra: event.extra });
    }
    sentryQueue.length = 0;
  } catch {
    // @sentry/react-native not installed — events queued or discarded
  }
};

export const captureError = (error: Error, context?: Record<string, unknown>) => {
  if (sentryEnabled) {
    try {
      const Sentry = require('@sentry/react-native');
      Sentry.captureException(error, { extra: context });
    } catch { /* ignore */ }
  }
};

export const captureMessage = (message: string, level: SentryEvent['level'] = 'info') => {
  const event: SentryEvent = { message, level };
  if (sentryEnabled) {
    try {
      const Sentry = require('@sentry/react-native');
      Sentry.captureMessage(message, { level });
    } catch { /* ignore */ }
  } else {
    sentryQueue.push(event);
  }
};
