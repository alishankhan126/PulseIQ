jest.mock('../db/connection', () => ({
  queryAll: jest.fn(),
}));

jest.mock('../services/marketData', () => ({
  getHistory: jest.fn(),
  getNews: jest.fn(),
  getQuotes: jest.fn(),
  changeOverHistory: jest.fn(),
}));

import { queryAll } from '../db/connection';
import { getHistory, getNews, getQuotes } from '../services/marketData';
import { mergeHeadlines, toneFromHeadlines } from '../services/sentiment';
import { computeSentiment } from '../services/sentiment';

const headline = (
  overrides: Partial<{
    id: string;
    headline: string;
    url: string;
    source: string;
    publishedAt: string;
    modelScore: number;
    sentimentLabel: 'positive' | 'neutral' | 'negative';
    engine: 'finbert' | 'keyword';
  }> = {},
) => ({
  id: 'news-1',
  headline: 'Unremarkable company update',
  summary: '',
  url: 'https://example.com/news-1',
  source: 'Example News',
  publishedAt: '2026-11-02T10:00:00.000Z',
  relatedTickers: ['AAPL'],
  ...overrides,
});

describe('sentiment headline helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses model scores when every headline is FinBERT-scored', () => {
    expect(
      toneFromHeadlines([
        headline({ modelScore: 0.8, engine: 'finbert', sentimentLabel: 'positive' }),
        headline({ modelScore: -0.4, engine: 'finbert', sentimentLabel: 'negative' }),
      ]),
    ).toBeCloseTo(1);
  });

  it('uses keyword tone when no model scores are available', () => {
    expect(
      toneFromHeadlines([
        headline({ headline: 'Shares surge on strong demand', engine: 'keyword' }),
        headline({ headline: 'Company faces a lawsuit', engine: 'keyword' }),
      ]),
    ).toBe(0);
  });

  it('blends FinBERT and keyword tone for mixed headlines', () => {
    expect(
      toneFromHeadlines([
        headline({ modelScore: 0.8, engine: 'finbert', sentimentLabel: 'positive' }),
        headline({ headline: 'Company shares rally', engine: 'keyword' }),
      ]),
    ).toBeCloseTo(4.5);
  });

  it('clamps accumulated model tone to the configured range', () => {
    expect(
      toneFromHeadlines(
        Array.from({ length: 20 }, (_, index) =>
          headline({
            id: `news-${index}`,
            url: `https://example.com/news-${index}`,
            modelScore: 1,
            engine: 'finbert',
            sentimentLabel: 'positive',
          }),
        ),
      ),
    ).toBe(30);
  });

  it('deduplicates by URL in favor of pipeline rows and orders newest first', () => {
    const merged = mergeHeadlines(
      [
        headline({
          id: 'pipeline-duplicate',
          headline: 'Pipeline version',
          url: 'https://example.com/shared',
          publishedAt: '2026-11-02T08:00:00.000Z',
        }),
        headline({
          id: 'pipeline-newest',
          url: 'https://example.com/pipeline',
          publishedAt: '2026-11-02T11:00:00.000Z',
        }),
      ],
      [
        headline({
          id: 'live-duplicate',
          headline: 'Live version',
          url: 'https://example.com/shared',
          publishedAt: '2026-11-02T12:00:00.000Z',
        }),
        headline({
          id: 'live-older',
          url: 'https://example.com/live',
          publishedAt: '2026-11-02T07:00:00.000Z',
        }),
      ],
      10,
    );

    expect(merged.map(item => item.id)).toEqual([
      'pipeline-newest',
      'pipeline-duplicate',
      'live-older',
    ]);
    expect(merged.find(item => item.url === 'https://example.com/shared')?.headline).toBe(
      'Pipeline version',
    );
  });

  it('uses imported FinBERT data for pipeline headlines', async () => {
    (queryAll as jest.Mock).mockReturnValue([
      {
        item_id: 'pipeline-aapl',
        title: 'Apple reports strong quarterly growth',
        summary: 'Guidance increased.',
        url: 'https://example.com/pipeline-aapl',
        source: 'Example News',
        published_at: '2026-11-02T10:00:00.000Z',
        sentiment_label: 'positive',
        sentiment_score: 0.8,
      },
    ]);
    (getQuotes as jest.Mock).mockResolvedValue([
      { ticker: 'AAPL', price: 100, changePercent: 1, asOf: '2026-11-02T12:00:00.000Z' },
    ]);
    (getHistory as jest.Mock).mockResolvedValue([
      { date: '2026-11-01', close: 100 },
      { date: '2026-11-02', close: 101 },
    ]);
    (getNews as jest.Mock).mockResolvedValue([]);

    const [result] = await computeSentiment([{ ticker: 'AAPL', company: 'Apple Inc.' }]);

    expect(result.headlines[0]).toMatchObject({
      id: 'pipeline-aapl',
      sentiment: 'positive',
      engine: 'finbert',
    });
  });

  it('keeps unscored pipeline headlines on keyword fallback', async () => {
    (queryAll as jest.Mock).mockReturnValue([
      {
        item_id: 'pipeline-aapl-unscored',
        title: 'Apple shares surge after a strong quarter',
        summary: '',
        url: 'https://example.com/pipeline-aapl-unscored',
        source: 'Example News',
        published_at: '2026-11-02T10:00:00.000Z',
        sentiment_label: null,
        sentiment_score: null,
      },
      {
        item_id: 'pipeline-aapl-empty-score',
        title: 'Apple shares rally after a strong quarter',
        summary: '',
        url: 'https://example.com/pipeline-aapl-empty-score',
        source: 'Example News',
        published_at: '2026-11-02T09:00:00.000Z',
        sentiment_label: 'positive',
        sentiment_score: '',
      },
    ]);
    (getQuotes as jest.Mock).mockResolvedValue([
      { ticker: 'AAPL', price: 100, changePercent: 1, asOf: '2026-11-02T12:00:00.000Z' },
    ]);
    (getHistory as jest.Mock).mockResolvedValue([{ date: '2026-11-02', close: 100 }]);
    (getNews as jest.Mock).mockResolvedValue([]);

    const [result] = await computeSentiment([{ ticker: 'AAPL', company: 'Apple Inc.' }]);

    expect(result.headlines).toHaveLength(2);
    expect(result.headlines.every(headline => headline.engine === 'keyword')).toBe(true);
    expect(result.headlines.map(headline => headline.sentiment)).toEqual(['positive', 'positive']);
  });
});
