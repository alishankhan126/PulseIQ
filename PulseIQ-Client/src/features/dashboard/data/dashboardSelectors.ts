import { FinancialEvent, SentimentData } from '@/types/index';

export type DashboardPulseStats = {
  upcomingCount: number;
  completedThisMonth: number;
  bullishCount: number;
  bearishCount: number;
  totalHeadlines: number;
  marketMoodScore: number | null;
};

export type TrendingHeadline = {
  id: string;
  ticker: string;
  title: string;
  source: string;
};

/**
 * Market Mood: prefers the backend's own aggregate (`marketAvgScore`, stamped on
 * every row by backend/src/services/sentiment.ts) and falls back to averaging the
 * per-company scores. Returns null when there is no live data so the UI can show an
 * explicit "unavailable" state instead of a fabricated 50.
 */
export const computeMarketMoodScore = (sentiment: SentimentData[]): number | null => {
  if (sentiment.length === 0) {
    return null;
  }

  const backendAvg = sentiment.find(
    item => Number.isFinite(item.marketAvgScore) && item.marketAvgScore > 0,
  )?.marketAvgScore;

  if (backendAvg !== undefined) {
    return Math.round(backendAvg);
  }

  return Math.round(sentiment.reduce((sum, item) => sum + item.score, 0) / sentiment.length);
};

export const getDashboardPulseStats = (
  events: FinancialEvent[],
  sentiment: SentimentData[],
): DashboardPulseStats => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const completedThisMonth = events.filter(
    e => e.status === 'completed' && new Date(e.date) >= monthStart,
  ).length;
  const upcomingCount = events.filter(e => e.status === 'upcoming').length;
  const bullishCount = sentiment.filter(
    item => item.level === 'positive' || item.level === 'very_positive',
  ).length;
  const bearishCount = sentiment.filter(
    item => item.level === 'negative' || item.level === 'very_negative',
  ).length;
  const totalHeadlines = sentiment.reduce((sum, item) => sum + item.newsCount, 0);
  const marketMoodScore = computeMarketMoodScore(sentiment);

  return {
    upcomingCount,
    completedThisMonth,
    bullishCount,
    bearishCount,
    totalHeadlines,
    marketMoodScore,
  };
};

export const getTrendingHeadlines = (sentiment: SentimentData[]): TrendingHeadline[] =>
  sentiment
    .filter(item => item.headlines.length > 0)
    .slice()
    .sort((a, b) => b.newsCount - a.newsCount)
    .slice(0, 5)
    .map(s => ({
      id: `trend-${s.ticker}`,
      ticker: s.ticker,
      title: s.headlines[0].title,
      source: s.headlines[0].source,
    }));

export const getWatchlistSentiment = (
  tickers: string[],
  sentiment: SentimentData[],
): SentimentData[] => {
  const seen = new Set<string>();
  const items: SentimentData[] = [];

  for (const ticker of tickers) {
    const key = String(ticker ?? '').toUpperCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const match = sentiment.find(item => item.ticker.toUpperCase() === key);
    if (match) items.push(match);
  }

  return items;
};

export const getTopSentiments = (sentiment: SentimentData[], limit = 4): SentimentData[] =>
  [...sentiment].sort((a, b) => b.score - a.score).slice(0, limit);
