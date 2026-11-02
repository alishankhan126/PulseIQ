import { Database as SqlJsDatabase } from 'sql.js';
import { getDb, saveDb } from './connection';

const LEGACY_COLUMNS: { table: string; column: string; ddl: string }[] = [
  {
    table: 'users',
    column: 'avatar',
    ddl: 'avatar TEXT',
  },
  {
    table: 'users',
    column: 'created_at',
    ddl: "created_at TEXT NOT NULL DEFAULT (datetime('now'))",
  },
  {
    table: 'users',
    column: 'watchlist',
    ddl: "watchlist TEXT NOT NULL DEFAULT '[]'",
  },
  {
    table: 'users',
    column: 'alert_preferences',
    ddl: `alert_preferences TEXT NOT NULL DEFAULT '{"earnings":true,"ipos":true,"leadership":false,"dividends":false,"sentiment":true}'`,
  },
  {
    table: 'users',
    column: 'reset_code',
    ddl: 'reset_code TEXT',
  },
  {
    table: 'users',
    column: 'reset_expires_at',
    ddl: 'reset_expires_at TEXT',
  },
  {
    table: 'events',
    column: 'sentiment',
    ddl: 'sentiment TEXT',
  },
  {
    table: 'events',
    column: 'key_highlights',
    ddl: 'key_highlights TEXT',
  },
  {
    table: 'events',
    column: 'analyst_consensus',
    ddl: 'analyst_consensus TEXT',
  },
  {
    table: 'events',
    column: 'related_event_ids',
    ddl: 'related_event_ids TEXT',
  },
  {
    table: 'events',
    column: 'market_impact',
    ddl: 'market_impact TEXT',
  },
  {
    table: 'sentiment',
    column: 'history',
    ddl: "history TEXT NOT NULL DEFAULT '[]'",
  },
  {
    table: 'sentiment',
    column: 'source_breakdown',
    ddl: "source_breakdown TEXT NOT NULL DEFAULT '[]'",
  },
  {
    table: 'sentiment',
    column: 'market_avg_score',
    ddl: 'market_avg_score INTEGER NOT NULL DEFAULT 50',
  },
  {
    table: 'market_indices',
    column: 'change_percent',
    ddl: 'change_percent REAL NOT NULL DEFAULT 0',
  },
  {
    table: 'news_items',
    column: 'sentiment_label',
    ddl: 'sentiment_label TEXT',
  },
  {
    table: 'news_items',
    column: 'sentiment_score',
    ddl: 'sentiment_score REAL',
  },
  {
    table: 'news_items',
    column: 'sentiment_confidence',
    ddl: 'sentiment_confidence REAL',
  },
  {
    table: 'news_items',
    column: 'sentiment_model',
    ddl: 'sentiment_model TEXT',
  },
  {
    table: 'news_items',
    column: 'scored_at',
    ddl: 'scored_at TEXT',
  },
  {
    table: 'companies',
    column: 'cik',
    ddl: 'cik INTEGER',
  },
  {
    table: 'companies',
    column: 'sic',
    ddl: 'sic TEXT',
  },
  {
    table: 'companies',
    column: 'sic_description',
    ddl: 'sic_description TEXT',
  },
  {
    table: 'companies',
    column: 'profile_updated_at',
    ddl: 'profile_updated_at TEXT',
  },
];

function getColumns(db: SqlJsDatabase, table: string): Set<string> {
  const stmt = db.prepare(`PRAGMA table_info(${table})`);
  const columns = new Set<string>();
  while (stmt.step()) {
    columns.add(String(stmt.getAsObject().name));
  }
  stmt.free();
  return columns;
}

function migrate(db: SqlJsDatabase) {
  let changed = false;
  for (const { table, column, ddl } of LEGACY_COLUMNS) {
    try {
      const columns = getColumns(db, table);
      if (columns.size === 0 || columns.has(column)) continue;
      db.run(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
      changed = true;
      console.log(`  🔧 Migrated ${table}.${column}`);
    } catch (err) {
      console.error(`  ⚠️  Failed to migrate ${table}.${column}:`, err);
    }
  }
  if (changed) saveDb();
}

export function createTables() {
  const db = getDb();

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      avatar TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      watchlist TEXT NOT NULL DEFAULT '[]',
      alert_preferences TEXT NOT NULL DEFAULT '{"earnings":true,"ipos":true,"leadership":false,"dividends":false,"sentiment":true}',
      reset_code TEXT,
      reset_expires_at TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      ticker TEXT UNIQUE NOT NULL,
      sector TEXT NOT NULL,
      exchange TEXT NOT NULL,
      description TEXT,
      cik INTEGER,
      sic TEXT,
      sic_description TEXT,
      profile_updated_at TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      company_id TEXT NOT NULL,
      title TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'upcoming',
      description TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      sentiment TEXT,
      ipo_data TEXT,
      earnings_data TEXT,
      leadership_data TEXT,
      key_highlights TEXT,
      analyst_consensus TEXT,
      related_event_ids TEXT,
      market_impact TEXT,
      FOREIGN KEY (company_id) REFERENCES companies(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sentiment (
      ticker TEXT PRIMARY KEY,
      company TEXT NOT NULL,
      score INTEGER NOT NULL,
      level TEXT NOT NULL,
      change_24h REAL NOT NULL DEFAULT 0,
      news_count INTEGER NOT NULL DEFAULT 0,
      headlines TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      history TEXT NOT NULL DEFAULT '[]',
      source_breakdown TEXT NOT NULL DEFAULT '[]',
      market_avg_score INTEGER NOT NULL DEFAULT 50
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS market_indices (
      name TEXT PRIMARY KEY,
      symbol TEXT NOT NULL,
      value REAL NOT NULL,
      change REAL NOT NULL DEFAULT 0,
      change_percent REAL NOT NULL DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS news_items (
      item_id TEXT PRIMARY KEY,
      ticker TEXT NOT NULL,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT '',
      published_at TEXT NOT NULL,
      scraped_at TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      sentiment_label TEXT,
      sentiment_score REAL,
      sentiment_confidence REAL,
      sentiment_model TEXT,
      scored_at TEXT
    )
  `);
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_news_items_ticker_published
    ON news_items(ticker, published_at)
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS price_bars (
      ticker TEXT NOT NULL,
      date TEXT NOT NULL,
      open REAL NOT NULL,
      high REAL NOT NULL,
      low REAL NOT NULL,
      close REAL NOT NULL,
      volume REAL NOT NULL DEFAULT 0,
      as_of TEXT NOT NULL,
      scraped_at TEXT NOT NULL,
      PRIMARY KEY (ticker, date)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS device_tokens (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      platform TEXT NOT NULL DEFAULT 'android',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_device_tokens_user
    ON device_tokens(user_id)
  `);

  migrate(db);
}
