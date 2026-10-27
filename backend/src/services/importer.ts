import fs from 'fs';
import path from 'path';
import { getDb, saveDb, queryOne } from '../db/connection';

const OUTBOX_DIR = process.env.OUTBOX_DIR
  ? path.resolve(process.env.OUTBOX_DIR)
  : path.resolve(__dirname, '../../../python/data/outbox');
const IMPORTED_DIR = path.join(OUTBOX_DIR, 'imported');
const MAX_ENVELOPE_AGE_MS = 24 * 60 * 60 * 1000; // stale-reject safety net

interface OutboxEnvelope {
  schema: number;
  job: string;
  produced_at: string;
  count: number;
  items: any[];
}

type ImportResult = { imported: number; skipped: number };

function importEvents(items: any[]): ImportResult {
  const db = getDb();
  let imported = 0;
  let skipped = 0;

  for (const item of items) {
    if (!item?.id || !item?.type || !item?.company_id || !item?.title || !item?.date) {
      skipped++;
      continue;
    }
    const company = queryOne('SELECT id FROM companies WHERE id = ?', [item.company_id]);
    if (!company) {
      skipped++;
      continue;
    }

    const tags = JSON.stringify(item.tags || []);
    const sentiment = item.sentiment || null;
    const dataJson = item.data ? JSON.stringify(item.data) : null;
    const ipoData = item.type === 'ipo' ? dataJson : null;
    const earningsData = item.type === 'earnings' ? dataJson : null;
    const leadershipData = item.type === 'leadership' ? dataJson : null;

    db.run(
      `INSERT INTO events (id, type, company_id, title, date, status, description, tags, sentiment, ipo_data, earnings_data, leadership_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         type = excluded.type,
         company_id = excluded.company_id,
         title = excluded.title,
         date = excluded.date,
         status = excluded.status,
         description = excluded.description,
         tags = excluded.tags,
         sentiment = excluded.sentiment,
         ipo_data = excluded.ipo_data,
         earnings_data = excluded.earnings_data,
         leadership_data = excluded.leadership_data`,
      [
        item.id,
        item.type,
        item.company_id,
        item.title,
        item.date,
        item.status || 'upcoming',
        item.description || '',
        tags,
        sentiment,
        ipoData,
        earningsData,
        leadershipData,
      ]
    );
    imported++;
  }

  saveDb();
  return { imported, skipped };
}

const NEWS_RETENTION_DAYS = 7; // table hygiene — publishing is already 24h-bounded

function importNews(items: any[]): ImportResult {
  const db = getDb();
  let imported = 0;
  let skipped = 0;

  for (const item of items) {
    if (!item?.item_id || !item?.ticker || !item?.title || !item?.url || !item?.published_at) {
      skipped++;
      continue;
    }
    db.run(
      `INSERT INTO news_items (item_id, ticker, title, url, source, published_at, scraped_at, summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(item_id) DO UPDATE SET
         source = excluded.source,
         summary = excluded.summary`,
      [
        item.item_id,
        String(item.ticker).toUpperCase(),
        item.title,
        item.url,
        item.source || '',
        item.published_at,
        item.scraped_at || new Date().toISOString(),
        item.summary || '',
      ]
    );
    imported++;
  }

  db.run(`DELETE FROM news_items WHERE datetime(published_at) < datetime('now', ?)`, [
    `-${NEWS_RETENTION_DAYS} days`,
  ]);

  saveDb();
  return { imported, skipped };
}

const PRICE_RETENTION_DAYS = 90; // covers the longest client range (3mo)

function importPrices(items: any[]): ImportResult {
  const db = getDb();
  let imported = 0;
  let skipped = 0;

  for (const item of items) {
    const close = Number(item?.close);
    if (!item?.ticker || !item?.date || !Number.isFinite(close)) {
      skipped++;
      continue;
    }
    const open = Number.isFinite(Number(item.open)) ? Number(item.open) : close;
    const high = Number.isFinite(Number(item.high)) ? Number(item.high) : close;
    const low = Number.isFinite(Number(item.low)) ? Number(item.low) : close;
    const volume = Number.isFinite(Number(item.volume)) ? Number(item.volume) : 0;

    db.run(
      `INSERT INTO price_bars (ticker, date, open, high, low, close, volume, as_of, scraped_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(ticker, date) DO UPDATE SET
         open = excluded.open,
         high = excluded.high,
         low = excluded.low,
         close = excluded.close,
         volume = excluded.volume,
         as_of = excluded.as_of,
         scraped_at = excluded.scraped_at`,
      [
        String(item.ticker).toUpperCase(),
        item.date,
        open,
        high,
        low,
        close,
        volume,
        item.as_of || new Date().toISOString(),
        item.scraped_at || new Date().toISOString(),
      ]
    );
    imported++;
  }

  db.run(`DELETE FROM price_bars WHERE date < date('now', ?)`, [`-${PRICE_RETENTION_DAYS} days`]);

  saveDb();
  return { imported, skipped };
}

const handlers: Record<string, (items: any[]) => ImportResult> = {
  events: importEvents,
  // sync_leadership publishes the same event shape (type='leadership' | 'merger')
  // under its own envelope name — reuses the events upsert.
  leadership: importEvents,
  news: importNews,
  prices: importPrices,
};

function moveImported(filePath: string, suffix: string): void {
  try {
    if (!fs.existsSync(IMPORTED_DIR)) {
      fs.mkdirSync(IMPORTED_DIR, { recursive: true });
    }
    const stem = path.basename(filePath, '.json');
    const dest = path.join(IMPORTED_DIR, `${stem}.${suffix}.json`);
    fs.renameSync(filePath, dest);
  } catch (err) {
    console.error(`[Importer] Failed to move ${filePath} to imported/:`, err);
  }
}

function importEnvelope(filePath: string): void {
  const fileName = path.basename(filePath);
  const stem = fileName.replace(/\.json$/, '');

  let envelope: OutboxEnvelope;
  try {
    envelope = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (err) {
    console.error(`[Importer] Failed to parse ${fileName}:`, err);
    return;
  }

  if (!envelope?.items || !Array.isArray(envelope.items)) {
    console.warn(`[Importer] ${fileName}: no items array, skipping`);
    return;
  }

  // Stale-reject: refuse envelopes older than 24h (safety net behind the
  // python-side freshness filter).
  const producedAt = new Date(envelope.produced_at).getTime();
  if (isNaN(producedAt) || Date.now() - producedAt > MAX_ENVELOPE_AGE_MS) {
    console.warn(`[Importer] ${fileName}: stale envelope (produced_at=${envelope.produced_at}), archiving`);
    moveImported(filePath, `stale-${Date.now()}`);
    return;
  }

  const handler = handlers[stem];
  if (!handler) {
    console.warn(`[Importer] ${fileName}: no handler for "${stem}", skipping`);
    return;
  }

  try {
    const result = handler(envelope.items);
    console.log(`[Importer] ${fileName}: imported ${result.imported}, skipped ${result.skipped}`);
    moveImported(filePath, String(Date.now()));
  } catch (err) {
    console.error(`[Importer] ${fileName}: import failed:`, err);
    // leave the file in place so the next poll retries
  }
}

export function pollOutbox(): void {
  try {
    if (!fs.existsSync(OUTBOX_DIR)) return;
    const files = fs
      .readdirSync(OUTBOX_DIR)
      .filter((f) => f.endsWith('.json') && !f.startsWith('.'));
    for (const file of files) {
      importEnvelope(path.join(OUTBOX_DIR, file));
    }
  } catch (err) {
    console.error('[Importer] Poll error:', err);
  }
}

let interval: ReturnType<typeof setInterval> | null = null;

export function startImporter(): void {
  if (interval) return;
  console.log(`[Importer] Watching ${OUTBOX_DIR}`);
  pollOutbox(); // initial poll on startup
  interval = setInterval(pollOutbox, 60_000);
}

export function stopImporter(): void {
  if (interval) {
    clearInterval(interval);
    interval = null;
  }
}
