interface Entry<T> {
  value: T;
  expiresAt: number;
  storedAt: number;
}

const store = new Map<string, Entry<unknown>>();

export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  const now = Date.now();
  store.set(key, { value, storedAt: now, expiresAt: now + ttlMs });
}

/** Returns the cached value even if expired, so callers can serve stale data when a refresh fails. */
export function cacheGetStale<T>(key: string): T | undefined {
  const entry = store.get(key);
  return entry ? (entry.value as T) : undefined;
}

export function cacheClear(): void {
  store.clear();
}

export const TTL = {
  quote: 30_000,
  index: 30_000,
  history: 5 * 60_000,
  news: 10 * 60_000,
  sentiment: 10 * 60_000,
} as const;

/** Deduplicates concurrent identical requests so N screens do not fire N upstream calls. */
const inflight = new Map<string, Promise<unknown>>();

export function dedupe<T>(key: string, factory: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;

  const promise = factory().finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, promise);
  return promise;
}
