import { getHistory, getNews, getQuotes, changeOverHistory, NewsItem, Quote } from './marketData';
import { SentimentData, SentimentHeadline, SentimentLevel, SentimentSourceBreakdown } from '../types';

/**
 * PulseIQ sentiment is a transparent, rule-based composite — NOT a machine-learning model.
 *
 *   score = clamp(
 *       50
 *     + priceMomentum5d * PRICE_WEIGHT        // real 5-day close-to-close move (%)
 *     + toneOffset                            // real headline keyword balance
 *     + volumeOffset                          // real article volume vs the tracked-set average
 *     + breadthOffset                         // real number of distinct publishers
 *   , 0, 100)
 *
 * Weights are deliberately conservative so a single sensational headline cannot swing a score.
 */
const PRICE_WEIGHT = 3.5;
const TONE_PER_HEADLINE = 2.5;
const VOLUME_MAX_OFFSET = 10;
const BREADTH_MAX_OFFSET = 5;
const MAX_HEADLINES_SCANNED = 30;

const POSITIVE_TERMS = [
  'surge', 'surges', 'surged', 'rally', 'rallies', 'rallied', 'record high', 'all-time high',
  'beats', 'beat expectations', 'exceeds', 'upbeat', 'boost', 'boosts', 'soar', 'soars', 'soared',
  'upgrade', 'upgraded', 'outperform', 'buyback', 'dividend raise', 'strong demand', 'growth',
  'profit jump', 'wins', 'expands', 'breakthrough', 'bullish', 'optimism', 'rebound', 'rebounds',
];

const NEGATIVE_TERMS = [
  'plunge', 'plunges', 'plunged', 'sink', 'sinks', 'slump', 'slumps', 'tumble', 'tumbles',
  'record low', 'misses', 'miss expectations', 'downgrade', 'downgraded', 'underperform',
  'layoff', 'layoffs', 'recall', 'probe', 'investigation', 'lawsuit', 'fine', 'fraud',
  'bearish', 'pessimism', 'selloff', 'sell-off', 'warning', 'cuts outlook', 'decline', 'falls',
  'weak demand', 'debt', 'bankruptcy', 'delisted',
];

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function scoreHeadline(headline: string): 'positive' | 'negative' | 'neutral' {
  const text = headline.toLowerCase();
  let positive = 0;
  let negative = 0;

  for (const term of POSITIVE_TERMS) if (text.includes(term)) positive++;
  for (const term of NEGATIVE_TERMS) if (text.includes(term)) negative++;

  if (positive > negative) return 'positive';
  if (negative > positive) return 'negative';
  return 'neutral';
}

function toneOffset(headlines: NewsItem[]): number {
  let offset = 0;
  for (const item of headlines.slice(0, MAX_HEADLINES_SCANNED)) {
    const verdict = scoreHeadline(item.headline);
    if (verdict === 'positive') offset += TONE_PER_HEADLINE;
    if (verdict === 'negative') offset -= TONE_PER_HEADLINE;
  }
  return clamp(offset, -30, 30);
}

function levelFor(score: number): SentimentLevel {
  if (score >= 80) return 'very_positive';
  if (score >= 60) return 'positive';
  if (score >= 40) return 'neutral';
  if (score >= 20) return 'negative';
  return 'very_negative';
}

function toSentimentHeadlines(items: NewsItem[]): SentimentHeadline[] {
  const seen = new Set<string>();
  return items.slice(0, 12).map((item, index) => {
    let id = item.id || `headline-${index}`;
    if (seen.has(id) || id === '[object Object]') {
      id = `headline-${index}`;
    }
    seen.add(id);
    return {
      id,
      title: item.headline,
      source: item.source,
      sentiment: scoreHeadline(item.headline),
      date: item.publishedAt,
    };
  });
}

function sourceBreakdown(items: NewsItem[]): SentimentSourceBreakdown[] {
  const bySource = new Map<string, { positive: number; neutral: number; negative: number }>();

  for (const item of items) {
    const source = item.source || 'Unknown';
    const bucket = bySource.get(source) ?? { positive: 0, neutral: 0, negative: 0 };
    bucket[scoreHeadline(item.headline)]++;
    bySource.set(source, bucket);
  }

  return [...bySource.entries()]
    .map(([source, counts]) => ({
      source,
      positive: counts.positive,
      neutral: counts.neutral,
      negative: counts.negative,
    }))
    .sort((a, b) => b.positive + b.neutral + b.negative - (a.positive + a.neutral + a.negative))
    .slice(0, 8);
}

interface ScoreInput {
  ticker: string;
  company: string;
  quote?: Quote;
  closes: number[];
  headlines: NewsItem[];
}

export function scoreCompany(input: ScoreInput): { score: number; components: Record<string, number> } {
  const momentum = input.closes.length > 1
    ? ((input.closes[input.closes.length - 1] - input.closes[0]) / input.closes[0]) * 100
    : input.quote?.changePercent ?? 0;

  const tone = toneOffset(input.headlines);
  const rawScore = 50 + momentum * PRICE_WEIGHT + tone;
  return {
    score: Math.round(clamp(rawScore, 0, 100)),
    components: { momentum, tone },
  };
}

/** Score history derived from the real close series, so the trend line is reproducible from market data. */
function buildHistory(closes: number[], tone: number): { date: string; score: number }[] {
  if (closes.length === 0) return [];
  const base = closes[0];
  if (!base) return [];

  return closes.map((close, index) => {
    const momentumToDate = ((close - base) / base) * 100;
    const score = Math.round(clamp(50 + momentumToDate * PRICE_WEIGHT + tone, 0, 100));
    return { date: new Date(Date.now() - (closes.length - 1 - index) * 24 * 60 * 60 * 1000).toISOString(), score };
  });
}

export async function computeSentiment(
  tracked: { ticker: string; company: string }[],
  limit = 15,
): Promise<SentimentData[]> {
  if (tracked.length === 0) return [];

  const tickers = tracked.map(item => item.ticker.toUpperCase());
  // Quotes are the backbone of the composite score; if the provider is unreachable we
  // let this throw so the route can serve its last known good snapshot instead of
  // quietly presenting an empty, unexplained screen.
  const quotes = await getQuotes(tickers);
  const quoteByTicker = new Map(quotes.map(quote => [quote.ticker, quote]));

  const resolved = tracked.filter(item => quoteByTicker.has(item.ticker.toUpperCase()));
  if (resolved.length === 0) {
    throw new Error('No quotes could be resolved for the tracked universe');
  }

  const rows = await Promise.all(
    resolved.map(async item => {
      const ticker = item.ticker.toUpperCase();
      const [closes, headlines] = await Promise.all([
        getHistory(ticker, '5d').then(points => points.map(point => point.close)).catch(() => [] as number[]),
        getNews({ ticker, limit: MAX_HEADLINES_SCANNED }).catch(() => [] as NewsItem[]),
      ]);
      return { ticker, company: item.company, quote: quoteByTicker.get(ticker), closes, headlines };
    }),
  );

  const averageHeadlines = rows.reduce((sum, row) => sum + row.headlines.length, 0) / rows.length || 1;
  const averageSources =
    rows.reduce((sum, row) => sum + new Set(row.headlines.map(h => h.source)).size, 0) / rows.length || 1;

  const results: SentimentData[] = rows.map(row => {
    const { score, components } = scoreCompany(row);
    const distinctSources = new Set(row.headlines.map(h => h.source)).size;
    const volumeOffset = clamp(((row.headlines.length - averageHeadlines) / averageHeadlines) * 5, -VOLUME_MAX_OFFSET, VOLUME_MAX_OFFSET);
    const breadthOffset = clamp(((distinctSources - averageSources) / averageSources) * BREADTH_MAX_OFFSET, -BREADTH_MAX_OFFSET, BREADTH_MAX_OFFSET);

    const finalScore = Math.round(clamp(score + volumeOffset + breadthOffset, 0, 100));
    const closes = row.closes.length > 0 ? row.closes : [row.quote?.price ?? 0];
    const lastCloses = closes.slice(-2);
    const change24h =
      lastCloses.length === 2 && lastCloses[0]
        ? Number((((lastCloses[1] - lastCloses[0]) / lastCloses[0]) * 100).toFixed(2))
        : Number((row.quote?.changePercent ?? 0).toFixed(2));

    const tone = components.tone;

    return {
      ticker: row.ticker,
      company: row.company,
      score: finalScore,
      level: levelFor(finalScore),
      change24h,
      newsCount: row.headlines.length,
      headlines: toSentimentHeadlines(row.headlines),
      updatedAt: row.quote?.asOf ?? new Date().toISOString(),
      history: buildHistory(closes, tone),
      sourceBreakdown: sourceBreakdown(row.headlines),
      marketAvgScore: 0,
    } satisfies SentimentData;
  });

  const marketAvgScore = Math.round(
    results.reduce((sum, row) => sum + row.score, 0) / (results.length || 1),
  );

  return results
    .sort((a, b) => b.score - a.score)
    .map(row => ({ ...row, marketAvgScore }));
}

export { changeOverHistory };
