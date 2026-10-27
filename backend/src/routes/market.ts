import { Router, Request, Response } from 'express';
import { queryAll } from '../db/connection';
import { DEFAULT_INDEX_SYMBOLS, getHistory, getIndexQuotes, getQuotes, HistoryPoint, INDEX_SYMBOLS, RangeKey } from '../services/marketData';

const router = Router();

const RANGES: RangeKey[] = ['1d', '5d', '1mo', '3mo'];

// Daily-range merge plan: '1d' is intraday (5m bars) — live only. Daily ranges
// supplement the live series with pipeline-imported bars (outbox/prices.json ->
// importer -> price_bars), so a Yahoo outage or process restart still serves
// real closed-day history. lookbackDays is a generous calendar window;
// maxPoints preserves the range's trading-day semantics after merge.
const RANGE_PLAN: Record<Exclude<RangeKey, '1d'>, { lookbackDays: number; maxPoints: number }> = {
  '5d': { lookbackDays: 12, maxPoints: 7 },
  '1mo': { lookbackDays: 45, maxPoints: 23 },
  '3mo': { lookbackDays: 120, maxPoints: 66 },
};

/** Pipeline-imported daily bars (ticker keys use the provider ^SYMBOL form). */
function pipelineBars(ticker: string, lookbackDays: number): HistoryPoint[] {
  try {
    const cutoff = new Date(Date.now() - lookbackDays * 86_400_000).toISOString().slice(0, 10);
    const rows = queryAll(
      `SELECT * FROM price_bars WHERE ticker = ? AND date >= ? ORDER BY date ASC`,
      [ticker, cutoff]
    );
    return rows.map((row) => ({
      date: String(row.date),
      close: Number(row.close),
      open: Number(row.open),
      high: Number(row.high),
      low: Number(row.low),
      volume: Number(row.volume),
    }));
  } catch (err) {
    // A missing/broken table must never take the live series down with it.
    console.warn('[Market] Pipeline price bars unavailable:', err);
    return [];
  }
}

/** Pipeline first, live overrides same-day (intraday-fresh), newest maxPoints kept. */
function mergeHistory(pipeline: HistoryPoint[], live: HistoryPoint[], maxPoints: number): HistoryPoint[] {
  const byDate = new Map<string, HistoryPoint>();
  for (const point of pipeline) byDate.set(point.date.slice(0, 10), point);
  for (const point of live) byDate.set(point.date.slice(0, 10), point);
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-maxPoints);
}

router.get('/indices', async (_req: Request, res: Response) => {
  try {
    const rows = queryAll('SELECT * FROM market_indices ORDER BY name');

    const symbols = rows
      .map((row: any) => INDEX_SYMBOLS[String(row.name)] ?? INDEX_SYMBOLS[String(row.symbol)] ?? String(row.symbol))
      .filter(Boolean);

    const lookup = symbols.length > 0 ? symbols : DEFAULT_INDEX_SYMBOLS;
    const quotes = await getIndexQuotes([...new Set(lookup)]).catch(() => []);
    const quoteBySymbol = new Map(quotes.map(quote => [quote.ticker, quote]));

    const indices =
      quotes.length > 0
        ? rows.map((row: any) => {
            const symbol = INDEX_SYMBOLS[String(row.name)] ?? INDEX_SYMBOLS[String(row.symbol)] ?? String(row.symbol);
            const quote = quoteBySymbol.get(symbol);
            return {
              name: row.name,
              symbol: row.symbol,
              value: quote?.price ?? row.value,
              change: quote?.change ?? row.change,
              changePercent: quote?.changePercent ?? row.change_percent,
              asOf: quote?.asOf,
            };
          })
        : rows.map((row: any) => ({
            name: row.name,
            symbol: row.symbol,
            value: row.value,
            change: row.change,
            changePercent: row.change_percent,
            asOf: undefined,
          }));

    res.json(indices);
  } catch (err) {
    console.error('[Market] Indices error:', err);
    res.status(500).json({ message: 'Failed to load market indices' });
  }
});

router.get('/quotes', async (req: Request, res: Response) => {
  try {
    const raw = String(req.query.symbols ?? '');
    const symbols = raw
      .split(',')
      .map(symbol => symbol.trim().toUpperCase())
      .filter(Boolean);

    if (symbols.length === 0) {
      res.status(400).json({ message: 'Provide symbols as a comma-separated query parameter' });
      return;
    }
    if (symbols.length > 50) {
      res.status(400).json({ message: 'A maximum of 50 symbols can be requested at once' });
      return;
    }

    const quotes = await getQuotes(symbols);
    res.json({ quotes, asOf: new Date().toISOString() });
  } catch (err) {
    console.error('[Market] Quotes error:', err);
    res.status(502).json({ message: 'Failed to load quotes from the market data provider' });
  }
});

router.get('/history/:ticker', async (req: Request, res: Response) => {
  try {
    const ticker = String(req.params.ticker ?? '').trim().toUpperCase();
    if (!ticker) {
      res.status(400).json({ message: 'Ticker is required' });
      return;
    }

    const requested = String(req.query.range ?? '5d') as RangeKey;
    const range = RANGES.includes(requested) ? requested : '5d';

    const providerSymbol = INDEX_SYMBOLS[ticker] ?? ticker;
    const plan = range !== '1d' ? RANGE_PLAN[range as Exclude<RangeKey, '1d'>] : undefined;
    const pipeline = plan ? pipelineBars(providerSymbol, plan.lookbackDays) : [];

    let live: HistoryPoint[] = [];
    try {
      live = await getHistory(providerSymbol, range);
    } catch (err) {
      if (pipeline.length === 0) throw err; // nothing to serve — surface the failure
      console.warn('[Market] Live provider failed, serving pipeline bars only:', err);
    }

    const points = plan ? mergeHistory(pipeline, live, plan.maxPoints) : live;
    if (points.length === 0) {
      res.status(404).json({ message: `No price history available for ${ticker}` });
      return;
    }

    res.json({ ticker, range, points, source: pipeline.length > 0 ? (live.length > 0 ? 'pipeline+live' : 'pipeline') : 'live' });
  } catch (err) {
    console.error('[Market] History error:', err);
    res.status(502).json({ message: 'Failed to load price history from the market data provider' });
  }
});

export default router;
