jest.mock('../db/connection', () => ({
  getDb: jest.fn(),
  saveDb: jest.fn(),
  queryOne: jest.fn(),
}));

import { getDb, saveDb } from '../db/connection';
import { importCompanyProfiles } from '../services/importer';

describe('company profile importer', () => {
  const run = jest.fn();
  const getRowsModified = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (getDb as jest.Mock).mockReturnValue({ run, getRowsModified });
    run.mockImplementation((_sql: string, params: unknown[]) => {
      getRowsModified.mockReturnValue(params[7] === 'AAPL' ? 1 : 0);
    });
  });

  it('updates registered companies, preserving omitted fields, and skips unknown tickers', () => {
    const result = importCompanyProfiles([
      {
        ticker: 'aapl',
        cik: 320193,
        name: 'Apple Inc.',
        sic: '3571',
        sic_description: 'Electronic Computers',
        exchange: 'NASDAQ',
        sector: 'technology',
        profile_updated_at: '2026-11-02T10:00:00.000Z',
      },
      {
        ticker: 'NEWCO',
        cik: 12345,
        name: 'Unknown Company',
        profile_updated_at: '2026-11-02T10:00:00.000Z',
      },
      {
        ticker: 'BAD',
        cik: 12346,
        name: 'Invalid Sector',
        sector: 'untrusted-sector',
        profile_updated_at: '2026-11-02T10:00:00.000Z',
      },
    ]);

    expect(result).toEqual({ imported: 1, skipped: 2 });
    expect(run).toHaveBeenCalledTimes(2);
    expect(run.mock.calls[0][0]).toContain('WHERE ticker = ?');
    expect(run.mock.calls[0][0]).not.toContain(', description =');
    expect(run.mock.calls[0][1]).toEqual([
      'Apple Inc.',
      'NASDAQ',
      'technology',
      320193,
      '3571',
      'Electronic Computers',
      '2026-11-02T10:00:00.000Z',
      'AAPL',
    ]);
    expect(saveDb).toHaveBeenCalledTimes(1);
  });

  it('rejects malformed or incomplete profile records without attempting updates', () => {
    const result = importCompanyProfiles([
      { ticker: 'AAPL', name: 'Apple Inc.', cik: 320193 },
      {
        ticker: 'AAPL',
        name: 'Apple Inc.',
        cik: 0,
        profile_updated_at: '2026-11-02T10:00:00.000Z',
      },
    ]);

    expect(result).toEqual({ imported: 0, skipped: 2 });
    expect(run).not.toHaveBeenCalled();
    expect(saveDb).toHaveBeenCalledTimes(1);
  });
});
