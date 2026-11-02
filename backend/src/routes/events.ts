import { Router, Request, Response } from 'express';
import { queryAll, queryOne } from '../db/connection';

const router = Router();

const COMPANY_COLUMNS =
  'c.id, c.name, c.ticker, c.sector, c.exchange, c.description, c.cik, c.sic, c.sic_description, c.profile_updated_at';

/**
 * Batch-load companies for a page of events in ONE query (was one query per
 * row) and return an id -> company map for the pure row mappers below.
 */
function loadCompanyMap(ids: (string | number)[]): Map<string | number, any> {
  const unique = [...new Set(ids.filter(id => id !== null && id !== undefined))];
  if (unique.length === 0) return new Map();

  const placeholders = unique.map(() => '?').join(', ');
  const rows = queryAll(
    `SELECT ${COMPANY_COLUMNS} FROM companies c WHERE c.id IN (${placeholders})`,
    unique,
  );
  return new Map(rows.map((row: any) => [row.id, row]));
}

function parseEventRow(row: any, companies: Map<string | number, any>) {
  const company = companies.get(row.company_id) ?? null;

  return {
    id: row.id,
    type: row.type,
    company: company
      ? {
          id: company.id,
          name: company.name,
          ticker: company.ticker,
          sector: company.sector,
          exchange: company.exchange,
          description: company.description,
          cik: company.cik ?? undefined,
          sic: company.sic ?? undefined,
          sicDescription: company.sic_description ?? undefined,
          profileUpdatedAt: company.profile_updated_at ?? undefined,
        }
      : null,
    title: row.title,
    date: row.date,
    status: row.status,
    description: row.description,
    tags: JSON.parse(row.tags || '[]'),
    sentiment: row.sentiment || undefined,
    ipoData: row.ipo_data ? JSON.parse(row.ipo_data) : undefined,
    earningsData: row.earnings_data ? JSON.parse(row.earnings_data) : undefined,
    leadershipData: row.leadership_data ? JSON.parse(row.leadership_data) : undefined,
    keyHighlights: row.key_highlights ? JSON.parse(row.key_highlights) : undefined,
    analystConsensus: row.analyst_consensus ? JSON.parse(row.analyst_consensus) : undefined,
    relatedEventIds: row.related_event_ids ? JSON.parse(row.related_event_ids) : undefined,
    marketImpact: row.market_impact || undefined,
  };
}

router.get('/', (req: Request, res: Response) => {
  try {
    const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
    const perPage = Math.min(Math.max(parseInt(req.query.perPage as string, 10) || 20, 1), 100);
    const type = req.query.type as string;
    const status = req.query.status as string;
    const offset = (page - 1) * perPage;

    let whereClause = '';
    const params: string[] = [];

    if (type && type !== 'all') {
      whereClause += ' WHERE e.type = ?';
      params.push(type);
    }
    if (status) {
      whereClause += whereClause ? ' AND e.status = ?' : ' WHERE e.status = ?';
      params.push(status);
    }

    // Paginate in SQL (was: load the full table, then slice in JS).
    const totalRow = queryOne(`SELECT COUNT(*) AS total FROM events e${whereClause}`, params);
    const total = Number(totalRow?.total ?? 0);

    const rows = queryAll(
      `SELECT e.* FROM events e${whereClause} ORDER BY e.date DESC LIMIT ? OFFSET ?`,
      [...params, perPage, offset],
    );

    const companies = loadCompanyMap(rows.map((row: any) => row.company_id));

    res.json({
      events: rows.map((row: any) => parseEventRow(row, companies)),
      meta: {
        page,
        perPage,
        total,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (err) {
    console.error('[Events] List error:', err);
    res.status(500).json({ message: 'Failed to load events' });
  }
});

router.get('/search', (req: Request, res: Response) => {
  try {
    const q = String(req.query.q ?? '').trim();
    if (!q) {
      res.status(400).json({ message: 'Search query is required' });
      return;
    }

    const term = `%${q}%`;
    // Match on event title OR the linked company name/ticker — the previous
    // implementation built a search term and then filtered in JS without it.
    const rows = queryAll(
      `SELECT e.* FROM events e
       JOIN companies c ON c.id = e.company_id
       WHERE e.title LIKE ? OR c.name LIKE ? OR c.ticker LIKE ?
       ORDER BY e.date DESC
       LIMIT 50`,
      [term, term, term],
    );

    const companies = loadCompanyMap(rows.map((row: any) => row.company_id));

    res.json({ events: rows.map((row: any) => parseEventRow(row, companies)) });
  } catch (err) {
    console.error('[Events] Search error:', err);
    res.status(500).json({ message: 'Search failed' });
  }
});

router.get('/:id', (req: Request, res: Response) => {
  try {
    const row = queryOne('SELECT * FROM events WHERE id = ?', [req.params.id]);

    if (!row) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }

    const event = parseEventRow(row, loadCompanyMap([row.company_id]));

    if (event.relatedEventIds?.length) {
      const relatedIds = event.relatedEventIds as string[];
      const relatedRows = queryAll(
        `SELECT * FROM events WHERE id IN (${relatedIds.map(() => '?').join(', ')})`,
        relatedIds,
      );
      const relatedCompanies = loadCompanyMap(relatedRows.map((r: any) => r.company_id));
      event.relatedEventIds = relatedRows.map((r: any) => parseEventRow(r, relatedCompanies));
    }

    res.json(event);
  } catch (err) {
    console.error('[Events] Detail error:', err);
    res.status(500).json({ message: 'Failed to load event' });
  }
});

export default router;
