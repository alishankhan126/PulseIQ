import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env';
import { createTables } from './db/schema';
import { initDb, queryOne } from './db/connection';
import { errorHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';
import { startImporter } from './services/importer';
import { loadSnapshots } from './services/marketData/cache';
import { getIndexQuotes } from './services/marketData';
import { loadSentiment } from './routes/sentiment';
import authRoutes from './routes/auth';
import meRoutes from './routes/me';
import eventRoutes from './routes/events';
import marketRoutes from './routes/market';
import newsRoutes from './routes/news';
import sentimentRoutes from './routes/sentiment';

const app = express();

app.use(helmet());

// Compact access log. Health checks are polled frequently by the app and the
// importer watchdog, so they are skipped to keep the log readable.
app.use((req, res, next) => {
  if (req.path === '/api/health') {
    next();
    return;
  }
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[HTTP] ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());

// Generous ceiling for normal app traffic (dashboard polling across devices).
// Raised under jest so a single test file cannot trip the limiter; the
// middleware stays mounted so its headers remain assertable.
const globalLimiter = rateLimit({
  windowMs: 60_000,
  limit: process.env.NODE_ENV === 'test' ? 100_000 : 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many requests — slow down and retry shortly' },
});

// Strict ceiling on credential endpoints to blunt brute-force attempts.
const authLimiter = rateLimit({
  windowMs: 60_000,
  limit: process.env.NODE_ENV === 'test' ? 100_000 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many auth attempts — try again in a minute' },
});

app.use('/api', globalLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/me', authMiddleware, meRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/sentiment', sentimentRoutes);

// JSON 404 for anything that matched no route above.
app.use((_req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use(errorHandler);

async function autoSeedIfEmpty() {
  const count = queryOne('SELECT COUNT(*) as cnt FROM events');
  if (!count || count.cnt === 0) {
    const { seed } = await import('./db/seed');
    await seed();
    console.log('  📦 Auto-seeded database with initial data');
  }
}

export async function start() {
  await initDb();
  createTables();
  await autoSeedIfEmpty();

  // Under jest both the importer watchdog and the upstream warm-up would spawn
  // timers/network calls that keep workers alive for no benefit.
  if (process.env.NODE_ENV !== 'test') {
    startImporter();

    // Rehydrate persisted cache snapshots (sentiment aggregate, index quotes) so a
    // restart during a provider outage still has stale fallback data available.
    loadSnapshots();

    // Background warm-up: fetch index quotes and sentiment before the first user
    // request, so opening the dashboard does not pay the cold ~18s sentiment cost.
    void getIndexQuotes().catch(() => {});
    void loadSentiment().catch(() => {});
  }

  return app;
}

export default app;
