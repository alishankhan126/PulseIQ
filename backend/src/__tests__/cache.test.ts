import fs from 'fs';
import os from 'os';
import path from 'path';
import { cacheClear, cacheGet, cacheGetStale, cacheSet, loadSnapshots, TTL, dedupe } from '../services/marketData/cache';
import { env } from '../config/env';

describe('market data cache', () => {
  beforeEach(() => {
    cacheClear();
    // Snapshots from a previous test would leak through disk assertions.
    if (fs.existsSync(env.CACHE_DIR)) {
      for (const f of fs.readdirSync(env.CACHE_DIR)) {
        fs.rmSync(path.join(env.CACHE_DIR, f), { force: true });
      }
    }
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('stores and retrieves a fresh value', () => {
    cacheSet('quotes:AAPL', { price: 1 }, TTL.quote);
    expect(cacheGet('quotes:AAPL')).toEqual({ price: 1 });
  });

  it('returns undefined for an expired key but keeps the stale value', () => {
    jest.useFakeTimers({ doNotFake: [] });
    jest.setSystemTime(new Date('2026-10-29T12:00:00.000Z'));
    cacheSet('sentiment:all', [{ ticker: 'AAPL' }], TTL.sentiment);
    expect(cacheGet('sentiment:all')).toHaveLength(1);

    jest.setSystemTime(new Date('2026-10-29T12:11:00.000Z')); // past the 10m TTL
    expect(cacheGet('sentiment:all')).toBeUndefined();
    expect(cacheGetStale('sentiment:all')).toHaveLength(1);
    jest.useRealTimers();
  });

  it('persists sentiment snapshots to disk and rehydrates them via loadSnapshots', () => {
    cacheSet('sentiment:all', [{ ticker: 'MSFT', score: 66 }], TTL.sentiment);

    const files = fs.readdirSync(env.CACHE_DIR);
    expect(files.some(f => f.includes('sentiment'))).toBe(true);

    // Simulate a restart: wipe memory, reload from disk.
    cacheClear();
    expect(cacheGetStale('sentiment:all')).toBeUndefined();

    loadSnapshots();
    expect(cacheGetStale('sentiment:all')).toEqual([{ ticker: 'MSFT', score: 66 }]);
  });

  it('does not persist high-churn keys (quotes, history, news)', () => {
    cacheSet('quotes:AAPL,MSFT', [1, 2], TTL.quote);
    cacheSet('history:AAPL:5d', [1], TTL.history);
    cacheSet('news:market:20', [1], TTL.news);

    const files = fs.existsSync(env.CACHE_DIR) ? fs.readdirSync(env.CACHE_DIR) : [];
    expect(files.filter(f => f.endsWith('.json'))).toHaveLength(0);
  });

  it('restores snapshots with their original expiry (stale, not fresh)', () => {
    jest.useFakeTimers({ doNotFake: [] });
    jest.setSystemTime(new Date('2026-10-29T12:00:00.000Z'));
    cacheSet('sentiment:all', [{ ticker: 'AAPL' }], TTL.sentiment);

    jest.setSystemTime(new Date('2026-10-29T13:00:00.000Z')); // an hour later — like a restart
    cacheClear();
    loadSnapshots();

    expect(cacheGet('sentiment:all')).toBeUndefined(); // expired → not fresh
    expect(cacheGetStale('sentiment:all')).toHaveLength(1); // but usable as fallback
    jest.useRealTimers();
  });

  it('survives a corrupt snapshot file without throwing', () => {
    fs.mkdirSync(env.CACHE_DIR, { recursive: true });
    fs.writeFileSync(path.join(env.CACHE_DIR, 'sentiment_bad.json'), '{not json', 'utf8');
    expect(() => loadSnapshots()).not.toThrow();
    fs.rmSync(path.join(env.CACHE_DIR, 'sentiment_bad.json'), { force: true });
  });

  it('deduplicates concurrent identical work', async () => {
    let calls = 0;
    const factory = () =>
      new Promise<number>(resolve => {
        calls++;
        setTimeout(() => resolve(calls), 10);
      });

    const [a, b, c] = await Promise.all([dedupe('k', factory), dedupe('k', factory), dedupe('k', factory)]);
    expect(calls).toBe(1);
    expect(a).toBe(1);
    expect(b).toBe(1);
    expect(c).toBe(1);
  });

  it('clears inflight state after completion so a later call re-runs', async () => {
    let calls = 0;
    const factory = async () => ++calls;
    await dedupe('once', factory);
    await dedupe('once', factory);
    expect(calls).toBe(2);
  });
});

describe('snapshot file hygiene', () => {
  it('uses the configured CACHE_DIR under the OS temp dir during tests', () => {
    expect(env.CACHE_DIR.startsWith(os.tmpdir())).toBe(true);
    expect(env.DB_PATH.endsWith('pulseiq.db')).toBe(true);
  });
});
