import { Router, Request, Response } from 'express';
import { getNews } from '../services/marketData';
import { NewsItem } from '../services/marketData/types';
import { queryAll } from '../db/connection';

const router = Router();

// Synthetic ticker tag used by the python pipeline for market-wide headlines
// (mirrors python config.MARKET_TICKER).
const MARKET_TICKER = 'MARKET';
const NEWS_MAX_AGE_MS = 24 * 60 * 60 * 1000; // mirrors NEWS_MAX_AGE_HOURS

/** Recent pipeline-imported rows (outbox/news.json -> importer -> news_items). */
function pipelineNews(ticker: string | undefined, limit: number): NewsItem[] {
  try {
    const cutoff = new Date(Date.now() - NEWS_MAX_AGE_MS).toISOString();
    const target = ticker ?? MARKET_TICKER;
    const rows = queryAll(
      `SELECT * FROM news_items
       WHERE ticker = ? AND datetime(published_at) >= datetime(?)
       ORDER BY published_at DESC
       LIMIT ?`,
      [target, cutoff, limit]
    );
    return rows.map((row) => ({
      id: String(row.item_id),
      headline: String(row.title),
      summary: row.summary ? String(row.summary) : undefined,
      url: String(row.url),
      source: String(row.source || 'Pipeline'),
      publishedAt: String(row.published_at),
      relatedTickers: row.ticker !== MARKET_TICKER ? [String(row.ticker)] : undefined,
    }));
  } catch (err) {
    // A missing/broken table must never take the live feed down with it.
    console.warn('[News] Pipeline rows unavailable:', err);
    return [];
  }
}

/** Pipeline rows first (curated, universe-tagged), live fills the rest; dedupe by URL. */
function mergeNews(pipeline: NewsItem[], live: NewsItem[], limit: number): NewsItem[] {
  const seen = new Set<string>();
  const merged: NewsItem[] = [];
  for (const item of [...pipeline, ...live]) {
    const key = item.url || item.id;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  merged.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
  return merged.slice(0, limit);
}

router.get('/', async (req: Request, res: Response) => {
  try {
    const tickerRaw = req.query.ticker;
    const ticker =
      typeof tickerRaw === 'string' && tickerRaw.trim() ? tickerRaw.trim().toUpperCase() : undefined;
    const limitRaw = Number(req.query.limit);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 50) : 20;

    const pipeline = pipelineNews(ticker, limit);

    let live: NewsItem[] = [];
    try {
      live = await getNews({ ticker, limit });
    } catch (err) {
      if (pipeline.length === 0) throw err; // nothing to serve — surface the failure
      console.warn('[News] Live provider failed, serving pipeline rows only:', err);
    }

    const news = mergeNews(pipeline, live, limit);
    const source =
      pipeline.length > 0 ? (live.length > 0 ? 'pipeline+live' : 'pipeline') : 'live';

    res.json({
      ticker,
      news,
      asOf: new Date().toISOString(),
      source,
    });
  } catch (err) {
    console.error('[News] Error:', err);
    res.status(502).json({ message: 'Failed to load news from the provider' });
  }
});

export default router;
