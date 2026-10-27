export interface Quote {
  ticker: string;
  name?: string;
  currency?: string;
  price: number;
  change: number;
  changePercent: number;
  previousClose: number;
  dayHigh?: number;
  dayLow?: number;
  volume?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  marketState?: 'REGULAR' | 'PRE' | 'POST' | 'CLOSED';
  exchange?: string;
  asOf: string;
}

export interface HistoryPoint {
  date: string;
  close: number;
  open?: number;
  high?: number;
  low?: number;
  volume?: number;
}

export interface NewsItem {
  id: string;
  headline: string;
  summary?: string;
  url: string;
  source: string;
  imageUrl?: string;
  publishedAt: string;
  relatedTickers?: string[];
}

export type RangeKey = '1d' | '5d' | '1mo' | '3mo';

export interface MarketDataProvider {
  readonly name: string;
  readonly requiresKey: boolean;
  getQuotes(tickers: string[]): Promise<Quote[]>;
  getHistory(ticker: string, range: RangeKey): Promise<HistoryPoint[]>;
  getNews(options: { ticker?: string; limit: number }): Promise<NewsItem[]>;
}
