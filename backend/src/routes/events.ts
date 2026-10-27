import { Router, Request, Response } from 'express';
import { queryAll, queryOne } from '../db/connection';

const router = Router();

function parseEventRow(row: any) {
  const company = queryOne('SELECT * FROM companies WHERE id = ?', [row.company_id]);

  return {
    id: row.id,
    type: row.type,
    company: company ? {
      id: company.id,
      name: company.name,
      ticker: company.ticker,
      sector: company.sector,
      exchange: company.exchange,
      description: company.description,
    } : null,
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
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 20;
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

    const allRows = queryAll(
      `SELECT e.* FROM events e${whereClause} ORDER BY e.date DESC`,
      params
    );
    const total = allRows.length;

    const rows = allRows.slice(offset, offset + perPage);

    res.json({
      events: rows.map(parseEventRow),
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
    const q = req.query.q as string;
    if (!q) {
      res.status(400).json({ message: 'Search query is required' });
      return;
    }

    const searchTerm = `%${q}%`;
    const allEvents = queryAll(`
      SELECT e.* FROM events e
      JOIN companies c ON c.id = e.company_id
      ORDER BY e.date DESC
    `);

    const filtered = allEvents.filter((row: any) => {
      const company = queryOne('SELECT * FROM companies WHERE id = ?', [row.company_id]);
      const name = company?.name?.toLowerCase() || '';
      const ticker = company?.ticker?.toLowerCase() || '';
      const title = row.title?.toLowerCase() || '';
      const qLower = q.toLowerCase();
      return name.includes(qLower) || ticker.includes(qLower) || title.includes(qLower);
    });

    res.json({ events: filtered.map(parseEventRow) });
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

    const event = parseEventRow(row);

    if (event.relatedEventIds?.length) {
      const relatedIds = event.relatedEventIds as string[];
      const related = relatedIds
        .map((id: string) => {
          const r = queryOne('SELECT * FROM events WHERE id = ?', [id]);
          return r ? parseEventRow(r) : null;
        })
        .filter(Boolean);
      event.relatedEventIds = related;
    }

    res.json(event);
  } catch (err) {
    console.error('[Events] Detail error:', err);
    res.status(500).json({ message: 'Failed to load event' });
  }
});

export default router;
