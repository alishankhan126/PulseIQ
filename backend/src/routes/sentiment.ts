import { Router, Request, Response } from 'express';
import { queryAll } from '../db/connection';
import { cacheGet, cacheGetStale, cacheSet, dedupe, TTL } from '../services/marketData/cache';
import { computeSentiment } from '../services/sentiment';
import { SentimentData } from '../types';

const router = Router();

/**
 * The tracked universe comes from the `companies` table so adding a row there
 * automatically adds the ticker to quotes, news and sentiment.
 */
function trackedCompanies(): { ticker: string; company: string }[] {
  const rows = queryAll('SELECT name, ticker FROM companies ORDER BY ticker');
  return rows
    .map((row: any) => ({ ticker: String(row.ticker).toUpperCase(), company: String(row.name) }))
    .filter(row => row.ticker.length > 0);
}

/**
 * Warm-up entry point — also called from app.start() in the background so the
 * first dashboard load hits a warm cache instead of paying the cold ~18s cost.
 */
export async function loadSentiment(): Promise<SentimentData[]> {
  const cached = cacheGet<SentimentData[]>('sentiment:all');
  if (cached && cached.length > 0) return cached;

  // Serve-stale-while-revalidate: if we have an expired snapshot (including one
  // rehydrated from disk after a restart), return it immediately and refresh in
  // the background. The dashboard stays usable while the upstream call runs.
  const stale = cacheGetStale<SentimentData[]>('sentiment:all');
  if (stale && stale.length > 0) {
    dedupe('sentiment:all', async () => {
      try {
        const computed = await computeSentiment(trackedCompanies());
        if (computed.length > 0) cacheSet('sentiment:all', computed, TTL.sentiment);
      } catch (error) {
        console.warn('[Sentiment] background refresh failed, keeping stale snapshot:', error);
      }
    }).catch(() => {});
    return stale;
  }

  return dedupe('sentiment:all', async () => {
    try {
      const computed = await computeSentiment(trackedCompanies());
      if (computed.length === 0) {
        // An empty result means the providers gave us nothing usable. Caching it would
        // blank the sentiment screen for the whole TTL, so treat it as a failure.
        throw new Error('Sentiment computation produced no rows');
      }
      cacheSet('sentiment:all', computed, TTL.sentiment);
      return computed;
    } catch (error) {
      const staleAfterFailure = cacheGetStale<SentimentData[]>('sentiment:all');
      if (staleAfterFailure && staleAfterFailure.length > 0) {
        console.warn('[Sentiment] live compute failed, serving last known good snapshot:', error);
        return staleAfterFailure;
      }
      throw error;
    }
  });
}

router.get('/', async (_req: Request, res: Response) => {
  try {
    const sentiment = await loadSentiment();
    const source = sentiment.some(row => row.headlines.some(headline => headline.engine === 'finbert'))
      ? 'finbert-news-price-composite'
      : 'live-news-and-price-composite';
    res.json({ sentiment, source, asOf: new Date().toISOString() });
  } catch (err) {
    console.error('[Sentiment] List error:', err);
    res.status(502).json({ message: 'Failed to compute sentiment from live market data' });
  }
});

router.get('/:ticker', async (req: Request, res: Response) => {
  try {
    const ticker = String(req.params.ticker ?? '').trim().toUpperCase();
    const sentiment = await loadSentiment();
    const match = sentiment.find(row => row.ticker === ticker);

    if (!match) {
      res.status(404).json({ message: `Sentiment data not found for ticker: ${ticker}` });
      return;
    }

    res.json(match);
  } catch (err) {
    console.error('[Sentiment] Detail error:', err);
    res.status(502).json({ message: 'Failed to compute sentiment from live market data' });
  }
});

export default router;
