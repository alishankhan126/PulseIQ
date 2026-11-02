import { SentimentLevel } from '@/types/index';

export const LEVEL_META: Record<
  SentimentLevel,
  { color: string; bg: string; label: string; icon: string }
> = {
  very_positive: { color: '#15803D', bg: '#DCFCE7', label: 'Very Bullish', icon: 'trending-up' },
  positive: { color: '#16A34A', bg: '#DCFCE7', label: 'Bullish', icon: 'arrow-up' },
  neutral: { color: '#71717A', bg: '#F4F4F5', label: 'Neutral', icon: 'remove' },
  negative: { color: '#DC2626', bg: '#FEE2E2', label: 'Bearish', icon: 'arrow-down' },
  very_negative: { color: '#B91C1C', bg: '#FEE2E2', label: 'Very Bearish', icon: 'trending-down' },
};

export const HEADLINE_SENTIMENT_ICON = {
  positive: { icon: 'arrow-up-circle', color: '#22C55E', bg: '#DCFCE7' },
  neutral: { icon: 'remove-circle', color: '#9CA3AF', bg: '#F4F4F5' },
  negative: { icon: 'arrow-down-circle', color: '#EF4444', bg: '#FEE2E2' },
} as const;

export const AI_PROCESSING_STEPS = [
  { id: 1, label: 'Fetching live headlines', icon: 'newspaper-outline', detail: 'Pulling recent news per ticker' },
  { id: 2, label: 'Scoring headline tone', icon: 'text-outline', detail: 'FinBERT model + keyword fallback' },
  { id: 3, label: 'Applying source weights', icon: 'git-network-outline', detail: 'Balancing outlet credibility' },
  { id: 4, label: 'Reading price action', icon: 'trending-up-outline', detail: 'Real closes, 5-day trend' },
  { id: 5, label: 'Computing composite score', icon: 'calculator-outline', detail: 'Tone + trend, 0-100 scale' },
  { id: 6, label: 'Building report', icon: 'document-text-outline', detail: 'Charts, metrics & headlines' },
] as const;

/**
 * Must match `levelFor()` in backend/src/services/sentiment.ts exactly, otherwise a
 * score can render one level in the API response and a different one in the UI.
 */
export const getLevelFromScore = (score: number): SentimentLevel =>
  score >= 80
    ? 'very_positive'
    : score >= 60
      ? 'positive'
      : score >= 40
        ? 'neutral'
        : score >= 20
          ? 'negative'
          : 'very_negative';
