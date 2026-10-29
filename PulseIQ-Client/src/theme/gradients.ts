import { SentimentLevel } from '@/types/index';
import { getLevelFromScore } from '@features/sentiment/constants';

export type GradientPreset = 'primary' | 'bullish' | 'bearish' | 'neutral' | 'indigoSoft';

export const GRADIENTS: Record<GradientPreset, [string, string]> = {
  primary: ['#818CF8', '#6366F1'],
  bullish: ['#86EFAC', '#22C55E'],
  bearish: ['#FCA5A5', '#EF4444'],
  neutral: ['#E4E4E7', '#A1A1AA'],
  indigoSoft: ['#C7D2FE', '#818CF8'],
};

export const gradientForScore = (score: number): [string, string] => {
  const level = getLevelFromScore(score);
  if (level === 'very_positive' || level === 'positive') return GRADIENTS.bullish;
  if (level === 'very_negative' || level === 'negative') return GRADIENTS.bearish;
  if (level === 'neutral') return GRADIENTS.neutral;
  return GRADIENTS.primary;
};

export const gradientForLevel = (level: SentimentLevel): [string, string] => {
  if (level === 'very_positive' || level === 'positive') return GRADIENTS.bullish;
  if (level === 'very_negative' || level === 'negative') return GRADIENTS.bearish;
  return GRADIENTS.neutral;
};

export const gradientForChange = (change: number): [string, string] =>
  change >= 0 ? GRADIENTS.bullish : GRADIENTS.bearish;
