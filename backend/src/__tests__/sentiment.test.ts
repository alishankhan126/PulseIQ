import request from 'supertest';

jest.mock('../services/sentiment', () => ({
  computeSentiment: jest.fn(),
}));

import app, { start } from '../app';
import { computeSentiment } from '../services/sentiment';

const fakeRows = [
  {
    ticker: 'AAPL',
    company: 'Apple Inc.',
    score: 72,
    level: 'positive',
    change24h: 1.2,
    newsCount: 2,
    headlines: [{ id: 'head-1', title: 'Apple shares jump', source: 'Reuters', sentiment: 'positive', date: '2026-10-29T00:00:00.000Z', engine: 'finbert' }],
    updatedAt: '2026-10-29T00:00:00.000Z',
    history: [],
    sourceBreakdown: [],
    marketAvgScore: 60,
  },
  {
    ticker: 'TSLA',
    company: 'Tesla Inc.',
    score: 41,
    level: 'neutral',
    change24h: -0.4,
    newsCount: 1,
    headlines: [{ id: 'head-2', title: 'Tesla supply chain update', source: 'Bloomberg', sentiment: 'neutral', date: '2026-10-29T00:00:00.000Z', engine: 'keyword' }],
    updatedAt: '2026-10-29T00:00:00.000Z',
    history: [],
    sourceBreakdown: [],
    marketAvgScore: 60,
  },
];

describe('/api/sentiment routes (computeSentiment mocked — no network)', () => {
  beforeAll(async () => {
    (computeSentiment as jest.Mock).mockResolvedValue(fakeRows);
    await start();
  });

  it('returns the computed rows with an envelope', async () => {
    const res = await request(app).get('/api/sentiment');
    expect(res.status).toBe(200);
    expect(res.body.source).toBe('finbert-news-price-composite');
    expect(res.body.sentiment).toHaveLength(2);
    expect(res.body.sentiment[0].ticker).toBe('AAPL');
    expect(new Date(res.body.asOf).toString()).not.toBe('Invalid Date');
    expect(computeSentiment).toHaveBeenCalledTimes(1);
  });

  it('serves the cached result without recomputing', async () => {
    const res = await request(app).get('/api/sentiment');
    expect(res.status).toBe(200);
    expect(computeSentiment).not.toHaveBeenCalled(); // cleared between tests; cache hit → no recompute
  });

  it('returns a single ticker by symbol', async () => {
    const res = await request(app).get('/api/sentiment/tsla');
    expect(res.status).toBe(200);
    expect(res.body.ticker).toBe('TSLA');
    expect(res.body.score).toBe(41);
  });

  it('404s an unknown ticker', async () => {
    const res = await request(app).get('/api/sentiment/NOPE');
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/not found/i);
  });

  it('serves the stale snapshot when a later refresh fails', async () => {
    const { cacheClear, cacheForceExpire } = await import('../services/marketData/cache');
    const { computeSentiment: mock } = await import('../services/sentiment');

    cacheClear();
    (mock as jest.Mock).mockResolvedValueOnce(fakeRows);
    await request(app).get('/api/sentiment'); // warm a fresh snapshot

    cacheForceExpire('sentiment:all'); // next request attempts a refresh
    const res = await request(app).get('/api/sentiment');
    expect(res.status).toBe(200);
    expect(res.body.sentiment).toHaveLength(2);
  });

  it('keeps the keyword source when returned headlines have no FinBERT scores', async () => {
    const { cacheClear } = await import('../services/marketData/cache');
    cacheClear();
    (computeSentiment as jest.Mock).mockResolvedValueOnce(
      fakeRows.map(row => ({
        ...row,
        headlines: row.headlines.map(({ engine: _engine, ...headline }) => headline),
      })),
    );

    const res = await request(app).get('/api/sentiment');

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('live-news-and-price-composite');
  });
});
