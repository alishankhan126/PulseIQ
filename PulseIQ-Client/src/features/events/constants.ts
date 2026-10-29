import { SentimentLevel } from '@/types/index';

export const EVENT_TYPE_ICON: Record<string, string> = {
  ipo: 'rocket-outline',
  earnings: 'bar-chart-outline',
  leadership: 'briefcase-outline',
  merger: 'git-merge-outline',
  acquisition: 'business-outline',
  dividend: 'cash-outline',
};

export const STATUS_STYLE: Record<string, { bg: string; text: string; icon: string }> = {
  upcoming: { bg: '#EEF2FF', text: '#4338CA', icon: 'time-outline' },
  live: { bg: '#DCFCE7', text: '#15803D', icon: 'radio-button-on' },
  completed: { bg: '#F4F4F5', text: '#71717A', icon: 'checkmark-circle-outline' },
  cancelled: { bg: '#FEE2E2', text: '#DC2626', icon: 'close-circle-outline' },
};

export const SENTIMENT_BADGE: Record<SentimentLevel, { bg: string; text: string; label: string }> = {
  very_positive: { bg: '#DCFCE7', text: '#15803D', label: 'Very Bullish' },
  positive: { bg: '#DCFCE7', text: '#16A34A', label: 'Bullish' },
  neutral: { bg: '#F4F4F5', text: '#71717A', label: 'Neutral' },
  negative: { bg: '#FEE2E2', text: '#DC2626', label: 'Bearish' },
  very_negative: { bg: '#FEE2E2', text: '#B91C1C', label: 'Very Bearish' },
};
