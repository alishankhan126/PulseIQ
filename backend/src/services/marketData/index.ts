import { env } from '../../config/env';
import { cacheGet, cacheGetStale, cacheSet, dedupe, TTL } from './cache';
import { finnhubProvider } from './providers/finnhub';
import { yahooProvider } from './providers/yahoo';
import { HistoryPoint, MarketDataProvider, NewsItem, Quote, RangeKey } from './types';

export * from './types';

/**
 * Display names used by the seeded `market_indices` table mapped to real upstream symbols.
 * Yahoo and Finnhub both understand the Yahoo index notation.
 */
export const INDEX_SYMBOLS: Record<string, string> = {
  'S&P 500': '^GSPC',
  SPX: '^GSPC',
  'NASDAQ Composite': '^IXIC',
  NASDAQ: '^IXIC',
  IXIC: '^IXIC',
  'Dow Jones Industrial Average': '^DJI',
  'Dow Jones Industrial': '^DJI',
  'Dow Jones': '^DJI',
  DJI: '^DJI',
  'Russell 2000': '^RUT',
  RUT: '^RUT',
  'CBOE Volatility Index': '^VIX',
  VIX: '^VIX',
};

export const DEFAULT_INDEX_SYMBOLS = ['^GSPC', '^IXIC', '^DJI', '^RUT', '^VIX'];

function primaryProvider(): MarketDataProvider {
  return env.FINNHUB_API_KEY ? finnhubProvider : yahooProvider;
}

async function withFallback<T>(
  cacheKey: string,
  ttlMs: number,
  run: (provider: MarketDataProvider) => Promise<T>,
): Promise<T> {
  const cached = cacheGet<T>(cacheKey);
  if (cached !== undefined) return cached;

  return dedupe(cacheKey, async () => {
    const provider = primaryProvider();
    try {
      const value = await run(provider);
      cacheSet(cacheKey, value, ttlMs);
      return value;
    } catch (primaryError) {
      const stale = cacheGetStale<T>(cacheKey);
      if (stale !== undefined) {
        console.warn(`[MarketData] ${provider.name} failed, serving stale cache:`, primaryError);
        return stale;
      }

      if (provider.name !== yahooProvider.name) {
        try {
          const value = await run(yahooProvider);
          cacheSet(cacheKey, value, ttlMs);
          return value;
        } catch (fallbackError) {
          console.error(`[MarketData] fallback to yahoo also failed:`, fallbackError);
        }
      }

      throw primaryError;
    }
  });
}

export async function getQuotes(tickers: string[]): Promise<Quote[]> {
  const normalized = [...new Set(tickers.map(t => t.trim().toUpperCase()).filter(Boolean))];
  if (normalized.length === 0) return [];

  return withFallback(`quotes:${normalized.join(',')}`, TTL.quote, provider =>
    provider.getQuotes(normalized),
  );
}

export async function getQuote(ticker: string): Promise<Quote | null> {
  const quotes = await getQuotes([ticker]);
  return quotes[0] ?? null;
}

export async function getIndexQuotes(symbols: string[] = DEFAULT_INDEX_SYMBOLS): Promise<Quote[]> {
  return withFallback(`indices:${symbols.join(',')}`, TTL.index, provider => provider.getQuotes(symbols));
}

export async function getHistory(ticker: string, range: RangeKey = '5d'): Promise<HistoryPoint[]> {
  const symbol = ticker.trim().toUpperCase();
  return withFallback(`history:${symbol}:${range}`, TTL.history, provider => provider.getHistory(symbol, range));
}

export async function getNews(options: { ticker?: string; limit?: number }): Promise<NewsItem[]> {
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 50);
  const ticker = options.ticker?.trim().toUpperCase();
  const cacheKey = `news:${ticker ?? 'market'}:${limit}`;

  return withFallback(cacheKey, TTL.news, provider => provider.getNews({ ticker, limit }));
}

/** Percentage change across a real price series — used by the sentiment engine. */
export function changeOverHistory(points: HistoryPoint[]): number {
  if (points.length < 2) return 0;
  const first = points[0].close;
  const last = points[points.length - 1].close;
  if (!first) return 0;
  return ((last - first) / first) * 100;
}
