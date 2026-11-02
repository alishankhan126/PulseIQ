/**
 * Shared API/DB shapes. Only the types that are actually imported elsewhere
 * live here — historical dead shapes were removed 2026-10-29 (see Agent.md §7.3).
 */

export interface AuthPayload {
  userId: string;
  email: string;
}

export type SentimentLevel = 'very_positive' | 'positive' | 'neutral' | 'negative' | 'very_negative';

export interface SentimentHeadline {
  id: string;
  title: string;
  source: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  date: string;
  engine?: 'finbert' | 'keyword';
}

export interface SentimentHistoryPoint {
  date: string;
  score: number;
}

export interface SentimentSourceBreakdown {
  source: string;
  positive: number;
  neutral: number;
  negative: number;
}

export interface SentimentData {
  ticker: string;
  company: string;
  score: number;
  level: SentimentLevel;
  change24h: number;
  newsCount: number;
  headlines: SentimentHeadline[];
  updatedAt: string;
  history: SentimentHistoryPoint[];
  sourceBreakdown: SentimentSourceBreakdown[];
  marketAvgScore: number;
}
