import { env } from '../../../config/env';
import { HistoryPoint, MarketDataProvider, NewsItem, Quote, RangeKey } from '../types';

const BASE_URL = 'https://finnhub.io/api/v1';
const REQUEST_TIMEOUT_MS = 12_000;

const RANGE_DAYS: Record<RangeKey, number> = {
  '1d': 2,
  '5d': 7,
  '1mo': 31,
  '3mo': 92,
};

function apiKey(): string {
  return env.FINNHUB_API_KEY;
}

async function fetchJson(url: string): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Finnhub responded ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function toQuery(params: Record<string, string | number>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) search.set(key, String(value));
  return search.toString();
}

export const finnhubProvider: MarketDataProvider = {
  name: 'finnhub',
  requiresKey: true,

  async getQuotes(tickers: string[]): Promise<Quote[]> {
    const key = apiKey();
    if (!key) throw new Error('FINNHUB_API_KEY is not configured');

    const now = Math.floor(Date.now() / 1000);
    const quotes: Quote[] = [];

    await Promise.all(
      tickers.map(async ticker => {
        const symbol = ticker.trim().toUpperCase();
        try {
          const json = await fetchJson(`${BASE_URL}/quote?${toQuery({ symbol, token: key })}`);
          const price = Number(json?.c);
          const previousClose = Number(json?.pc);
          if (!Number.isFinite(price) || price <= 0) return;

          quotes.push({
            ticker: symbol,
            price,
            change: Number.isFinite(Number(json?.d)) ? Number(json.d) : price - previousClose,
            changePercent: Number.isFinite(Number(json?.dp)) ? Number(json.dp) : 0,
            previousClose: Number.isFinite(previousClose) ? previousClose : price,
            dayHigh: Number.isFinite(Number(json?.h)) ? Number(json.h) : undefined,
            dayLow: Number.isFinite(Number(json?.l)) ? Number(json.l) : undefined,
            asOf: Number.isFinite(Number(json?.t)) ? new Date(Number(json.t) * 1000).toISOString() : new Date(now * 1000).toISOString(),
          });
        } catch {
          // Individual symbol failure should not sink the batch; the caller falls back per ticker.
        }
      }),
    );

    return quotes;
  },

  async getHistory(ticker: string, range: RangeKey): Promise<HistoryPoint[]> {
    const key = apiKey();
    if (!key) throw new Error('FINNHUB_API_KEY is not configured');

    const to = Math.floor(Date.now() / 1000);
    const from = to - RANGE_DAYS[range] * 24 * 60 * 60;
    const symbol = ticker.trim().toUpperCase();

    const json = await fetchJson(
      `${BASE_URL}/stock/candle?${toQuery({ symbol, resolution: 'D', from, to, token: key })}`,
    );

    if (json?.s !== 'ok' || !Array.isArray(json?.t)) {
      throw new Error(`Finnhub has no candle data for ${symbol} (free tier may not include it)`);
    }

    return (json.t as number[])
      .map((timestamp, index) => ({
        date: new Date(timestamp * 1000).toISOString(),
        close: Number((json.c as number[])[index]),
        open: Number((json.o as number[])[index]),
        high: Number((json.h as number[])[index]),
        low: Number((json.l as number[])[index]),
        volume: Number((json.v as number[])[index]),
      }))
      .filter(point => Number.isFinite(point.close));
  },

  async getNews({ ticker, limit }): Promise<NewsItem[]> {
    const key = apiKey();
    if (!key) throw new Error('FINNHUB_API_KEY is not configured');

    const to = new Date();
    const from = new Date(to.getTime() - 7 * 24 * 60 * 60 * 1000);
    const format = (d: Date) => d.toISOString().slice(0, 10);

    const query = ticker
      ? toQuery({ symbol: ticker.trim().toUpperCase(), from: format(from), to: format(to), token: key })
      : toQuery({ category: 'general', from: format(from), to: format(to), token: key });

    const json = await fetchJson(`${BASE_URL}/${ticker ? 'company-news' : 'news'}?${query}`);
    if (!Array.isArray(json)) return [];

    return json.slice(0, limit).map((item: any): NewsItem => ({
      id: String(item?.id ?? item?.url),
      headline: String(item?.headline ?? '').trim(),
      summary: typeof item?.summary === 'string' ? item.summary.trim() : undefined,
      url: String(item?.url ?? ''),
      source: String(item?.source ?? 'Unknown').trim(),
      imageUrl: typeof item?.image === 'string' && item.image ? item.image : undefined,
      publishedAt: Number.isFinite(Number(item?.datetime))
        ? new Date(Number(item.datetime) * 1000).toISOString()
        : new Date().toISOString(),
      relatedTickers: Array.isArray(item?.related) ? item.related : ticker ? [ticker.trim().toUpperCase()] : undefined,
    }));
  },
};
