export interface AlertPreferences {
  earnings: boolean;
  ipos: boolean;
  leadership: boolean;
  dividends: boolean;
  sentiment: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  createdAt: string;
  watchlist: string[];
  alertPreferences: AlertPreferences;
}

export type Sector =
  | 'technology'
  | 'healthcare'
  | 'finance'
  | 'consumer'
  | 'energy'
  | 'communication'
  | 'industrials'
  | 'materials'
  | 'utilities'
  | 'real_estate';

export type Exchange = 'NYSE' | 'NASDAQ' | 'LSE' | 'TSX' | 'OTHER';

export type EventType = 'ipo' | 'earnings' | 'leadership' | 'dividend' | 'merger' | 'acquisition';

export type EventStatus = 'upcoming' | 'live' | 'completed' | 'cancelled';

export type SentimentLevel =
  | 'very_positive'
  | 'positive'
  | 'neutral'
  | 'negative'
  | 'very_negative';

export interface Company {
  id: string;
  name: string;
  ticker: string;
  sector: Sector;
  exchange: Exchange;
  description?: string;
  cik?: number;
  sic?: string;
  sicDescription?: string;
  profileUpdatedAt?: string;
}

export interface FinancialEvent {
  id: string;
  type: EventType;
  company: Company;
  title: string;
  date: string;
  status: EventStatus;
  description: string;
  tags: string[];
  sentiment?: SentimentLevel;
  ipoData?: IPOData;
  earningsData?: EarningsData;
  leadershipData?: LeadershipData;
  keyHighlights?: string[];
  analystConsensus?: AnalystConsensus;
  relatedEventIds?: string[];
  marketImpact?: string;
}

export interface IPOData {
  priceRange: { low: number; high: number };
  offeringPrice?: number;
  openingPrice?: number;
  sharesOffered: number;
  exchange: Exchange;
  underwriters: string[];
  expectedValuation: number;
  actualValuation?: number;
  changePercent?: number;
}

export interface EarningsData {
  period: string;
  expectedEPS: number;
  actualEPS?: number;
  expectedRevenue: number;
  actualRevenue?: number;
  beat?: boolean;
  surprisePercent?: number;
}

export interface LeadershipData {
  role: string;
  outgoingPerson?: string;
  incomingPerson?: string;
  effectiveDate?: string;
  reason?: string;
}

export interface AnalystConsensus {
  buy: number;
  hold: number;
  sell: number;
  targetPrice?: number;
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

export interface SentimentHeadline {
  id: string;
  title: string;
  source: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  date: string;
  engine?: 'finbert' | 'keyword';
}

export interface MarketIndex {
  name: string;
  symbol: string;
  value: number;
  change: number;
  changePercent: number;
  asOf?: string;
}

export type MarketRange = '1d' | '5d' | '1mo' | '3mo';

export interface MarketHistoryPoint {
  date: string;
  close: number;
  open?: number;
  high?: number;
  low?: number;
  volume?: number;
}

export interface MarketHistoryResponse {
  ticker: string;
  range: MarketRange;
  points: MarketHistoryPoint[];
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}
