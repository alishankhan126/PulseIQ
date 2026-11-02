import fs from 'fs';
import path from 'path';
import { env } from '../../config/env';

interface Entry<T> {
  value: T;
  expiresAt: number;
  storedAt: number;
}

const store = new Map<string, Entry<unknown>>();

export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  // Note: an expired entry is intentionally LEFT in the store. Deleting it here
  // would erase the last known good value before cacheGetStale() ever gets a
  // chance to read it, silently breaking every stale-fallback path. Entries are
  // bounded by the finite key space and overwritten by the next cacheSet.
  if (Date.now() > entry.expiresAt) return undefined;
  return entry.value as T;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  const now = Date.now();
  store.set(key, { value, storedAt: now, expiresAt: now + ttlMs });
  persistSnapshot(key);
}

/** Returns the cached value even if expired, so callers can serve stale data when a refresh fails. */
export function cacheGetStale<T>(key: string): T | undefined {
  const entry = store.get(key);
  return entry ? (entry.value as T) : undefined;
}

export function cacheClear(): void {
  store.clear();
}

/** Marks a key as expired in place (value stays available via cacheGetStale). Used by tests. */
export function cacheForceExpire(key: string): void {
  const entry = store.get(key);
  if (entry) entry.expiresAt = Date.now() - 1;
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

// ---------------------------------------------------------------------------
// Disk persistence for low-churn, high-value keys (sentiment aggregate, index
// quotes). Without this, a server restart during a provider outage has an
// empty in-memory cache and every endpoint 502s until the provider recovers.
// Quotes/history/news stay memory-only — they churn every 30s–5min and their
// snapshot would go stale before it is ever read back.
// ---------------------------------------------------------------------------

const PERSISTED_PREFIXES = ['sentiment:', 'indices:'];

function snapshotFileFor(key: string): string {
  return path.join(env.CACHE_DIR, `${key.replace(/[^a-zA-Z0-9^_]/g, '_')}.json`);
}

function shouldPersist(key: string): boolean {
  return PERSISTED_PREFIXES.some(prefix => key.startsWith(prefix));
}

/** Atomic write: temp file first, then rename, so a crash mid-write cannot corrupt the snapshot. */
function persistSnapshot(key: string): void {
  if (!shouldPersist(key)) return;
  const entry = store.get(key);
  if (!entry) return;

  try {
    fs.mkdirSync(env.CACHE_DIR, { recursive: true });
    const target = snapshotFileFor(key);
    const tmp = `${target}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ key, ...entry }), 'utf8');
    fs.renameSync(tmp, target);
  } catch (error) {
    console.warn(`[Cache] Failed to persist snapshot for ${key}:`, error);
  }
}

/**
 * Rehydrates persisted snapshots into the in-memory store on startup.
 * Entries are restored with their ORIGINAL storedAt/expiresAt so an old
 * snapshot correctly reads as expired (served only via cacheGetStale) rather
 * than masquerading as fresh data.
 */
export function loadSnapshots(): void {
  let files: string[];
  try {
    files = fs.readdirSync(env.CACHE_DIR).filter(f => f.endsWith('.json'));
  } catch {
    return; // directory does not exist yet — nothing to load
  }

  let restored = 0;
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(env.CACHE_DIR, file), 'utf8');
      const parsed = JSON.parse(raw) as { key: string; value: unknown; storedAt: number; expiresAt: number };
      if (parsed && typeof parsed.key === 'string' && parsed.storedAt && parsed.expiresAt) {
        store.set(parsed.key, {
          value: parsed.value,
          storedAt: parsed.storedAt,
          expiresAt: parsed.expiresAt,
        });
        restored++;
      }
    } catch (error) {
      console.warn(`[Cache] Skipping corrupt snapshot ${file}:`, error);
    }
  }

  if (restored > 0) {
    console.log(`  💾 Restored ${restored} cache snapshot(s) from disk`);
  }
}
