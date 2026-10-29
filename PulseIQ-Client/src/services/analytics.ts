export const analytics = {
  logEvent: (eventName: string, params?: Record<string, unknown>) => {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log(`[Analytics] ${eventName}`, params ?? {});
    }
  },
  reportError: (error: unknown, context?: Record<string, unknown>) => {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn('[Analytics] error', error, context ?? {});
    }
  },
};
