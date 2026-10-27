import { XMLParser } from 'fast-xml-parser';
import { HistoryPoint, MarketDataProvider, NewsItem, Quote, RangeKey } from '../types';

const CHART_URL = 'https://query1.finance.yahoo.com/v8/finance/chart';
const SPARK_URL = 'https://query1.finance.yahoo.com/v7/finance/spark';
const GOOGLE_NEWS_RSS = 'https://news.google.com/rss/search';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const REQUEST_TIMEOUT_MS = 12_000; // reloaded
const SPARK_BATCH_SIZE = 20;

const RANGE_TO_YAHOO: Record<RangeKey, string> = {
  '1d': '1d',
  '5d': '5d',
  '1mo': '1mo',
  '3mo': '3mo',
};

const xmlParser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

/** Connect blips and upstream rate limits are common; a short retry hides most of them. */
const RETRY_DELAYS_MS = [750, 1500];

function isTransient(error: unknown): boolean {
  const err = error as { code?: string; message?: string };
  const code = String(err?.code ?? '');
  const message = String(err?.message ?? '');
  return (
    code.includes('TIMEOUT') ||
    code.includes('ECONNRESET') ||
    code.includes('ECONNREFUSED') ||
    code.includes('EAI_AGAIN') ||
    message.includes('fetch failed') ||
    message.includes('aborted') ||
    /responded (429|5\d\d)/.test(message)
  );
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === RETRY_DELAYS_MS.length || !isTransient(error)) throw error;
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }
  throw lastError;
}

/**
 * Yahoo returns HTTP 404 for symbols it does not know about, which is an expected
 * "not found" outcome rather than a provider outage. When `allowNotFound` is set that
 * case resolves to null so callers can map it to an empty result instead of an error.
 */
async function fetchJson(url: string, options: { allowNotFound?: boolean } = {}): Promise<any | null> {
  return withRetry(async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: controller.signal,
      });
      if (response.status === 404 && options.allowNotFound) {
        return null;
      }
      if (!response.ok) {
        throw new Error(`Yahoo responded ${response.status} for ${url}`);
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  });
}

async function fetchText(url: string): Promise<string> {
  return withRetry(async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, application/xml, text/xml' },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`RSS responded ${response.status} for ${url}`);
      }
      return await response.text();
    } finally {
      clearTimeout(timer);
    }
  });
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function toQuote(symbol: string, meta: any): Quote | null {
  const price = Number(meta?.regularMarketPrice);
  if (!Number.isFinite(price)) return null;

  const previousClose = Number(meta?.chartPreviousClose ?? meta?.previousClose ?? price);
  const rawChange = Number(meta?.fulldayChange);
  const change = Number.isFinite(rawChange) ? rawChange : price - previousClose;
  const rawChangePercent = Number(meta?.fulldayChangePercent ?? meta?.regularMarketChangePercent);
  const changePercent = Number.isFinite(rawChangePercent)
    ? rawChangePercent
    : previousClose
      ? (change / previousClose) * 100
      : 0;

  const asOfEpoch = Number(meta?.regularMarketTime);
  return {
    ticker: symbol,
    name: meta?.longName || meta?.shortName,
    currency: meta?.currency,
    price,
    change,
    changePercent,
    previousClose,
    dayHigh: Number.isFinite(Number(meta?.regularMarketDayHigh)) ? Number(meta.regularMarketDayHigh) : undefined,
    dayLow: Number.isFinite(Number(meta?.regularMarketDayLow)) ? Number(meta.regularMarketDayLow) : undefined,
    volume: Number.isFinite(Number(meta?.regularMarketVolume)) ? Number(meta.regularMarketVolume) : undefined,
    fiftyTwoWeekHigh: Number.isFinite(Number(meta?.fiftyTwoWeekHigh)) ? Number(meta.fiftyTwoWeekHigh) : undefined,
    fiftyTwoWeekLow: Number.isFinite(Number(meta?.fiftyTwoWeekLow)) ? Number(meta.fiftyTwoWeekLow) : undefined,
    marketState: meta?.marketState,
    exchange: meta?.fullExchangeName || meta?.exchangeName,
    asOf: Number.isFinite(asOfEpoch) ? new Date(asOfEpoch * 1000).toISOString() : new Date().toISOString(),
  };
}

export const yahooProvider: MarketDataProvider = {
  name: 'yahoo',
  requiresKey: false,

  async getQuotes(tickers: string[]): Promise<Quote[]> {
    const symbols = tickers.map(t => t.trim().toUpperCase()).filter(Boolean);
    if (symbols.length === 0) return [];

    const quotes: Quote[] = [];
    for (const batch of chunk(symbols, SPARK_BATCH_SIZE)) {
      const url = `${SPARK_URL}?symbols=${encodeURIComponent(batch.join(','))}&range=1d&interval=5m`;
      // A batch can contain symbols Yahoo does not know; unknown ones are simply
      // omitted so one stale ticker never fails the whole batch.
      const json = await fetchJson(url, { allowNotFound: true });
      if (!json) continue;

      const results = json?.spark?.result ?? [];
      for (const entry of results) {
        const meta = entry?.response?.[0]?.meta;
        const quote = toQuote(entry?.symbol ?? '', meta);
        if (quote) quotes.push(quote);
      }
    }
    return quotes;
  },

  async getHistory(ticker: string, range: RangeKey): Promise<HistoryPoint[]> {
    const symbol = encodeURIComponent(ticker.trim().toUpperCase());
    const interval = range === '1d' ? '5m' : '1d';
    const url = `${CHART_URL}/${symbol}?interval=${interval}&range=${RANGE_TO_YAHOO[range]}`;
    const json = await fetchJson(url, { allowNotFound: true });

    const result = json?.chart?.result?.[0];
    if (!result) return [];

    const timestamps: number[] = result.timestamp ?? [];
    const closes: (number | null)[] = result?.indicators?.quote?.[0]?.close ?? [];
    const opens: (number | null)[] = result?.indicators?.quote?.[0]?.open ?? [];
    const highs: (number | null)[] = result?.indicators?.quote?.[0]?.high ?? [];
    const lows: (number | null)[] = result?.indicators?.quote?.[0]?.low ?? [];
    const volumes: (number | null)[] = result?.indicators?.quote?.[0]?.volume ?? [];

    const points: HistoryPoint[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const close = closes[i];
      if (!Number.isFinite(close as number)) continue;
      points.push({
        date: new Date(timestamps[i] * 1000).toISOString(),
        close: close as number,
        open: Number.isFinite(opens[i] as number) ? (opens[i] as number) : undefined,
        high: Number.isFinite(highs[i] as number) ? (highs[i] as number) : undefined,
        low: Number.isFinite(lows[i] as number) ? (lows[i] as number) : undefined,
        volume: Number.isFinite(volumes[i] as number) ? (volumes[i] as number) : undefined,
      });
    }
    return points;
  },

  async getNews({ ticker, limit }): Promise<NewsItem[]> {
    const query = ticker ? `${ticker.trim().toUpperCase()} stock` : 'stock market';
    const url = `${GOOGLE_NEWS_RSS}?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const xml = await fetchText(url);

    const parsed = xmlParser.parse(xml);
    const rawItems = parsed?.rss?.channel?.item;
    const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

    return items.slice(0, limit).map((item: any, index: number): NewsItem => {
      const sourceName = typeof item?.source === 'object' ? item?.source?.['#text'] : item?.source;
      const publishedAt = item?.pubDate ? new Date(item.pubDate) : new Date();
      const rawGuid = item?.guid;
      const guid =
        typeof rawGuid === 'object'
          ? rawGuid?.['_'] ?? rawGuid?.['#text'] ?? rawGuid?.['@_isPermaLink']
          : rawGuid;
      return {
        id: String(guid ?? item?.link ?? `${ticker ?? 'market'}-${index}`),
        headline: String(item?.title ?? '').trim(),
        summary: typeof item?.description === 'string' ? item.description.trim() : undefined,
        url: String(item?.link ?? ''),
        source: String(sourceName ?? 'Unknown').trim(),
        imageUrl:
          typeof item?.['media:content']?.['@_url'] === 'string'
            ? item['media:content']['@_url']
            : undefined,
        publishedAt: Number.isNaN(publishedAt.getTime()) ? new Date().toISOString() : publishedAt.toISOString(),
        relatedTickers: ticker ? [ticker.trim().toUpperCase()] : undefined,
      };
    });
  },
};
