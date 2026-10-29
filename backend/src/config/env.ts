import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  PORT: parseInt(process.env.PORT || '3001', 10),
  JWT_SECRET: process.env.JWT_SECRET || 'pulseiq-dev-secret-key',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  DB_PATH: process.env.DB_PATH || './data/pulseiq.db',
  /** Directory where low-churn cache snapshots (sentiment, indices) are persisted to disk. */
  CACHE_DIR: process.env.CACHE_DIR || './data/cache',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  IS_DEV: process.env.NODE_ENV !== 'production',
  /**
   * Optional. When set, Finnhub is used as the primary market-data provider and the
   * keyless Yahoo Finance + Google News path becomes the automatic fallback.
   * Without a key the app runs entirely on the free providers.
   */
  FINNHUB_API_KEY: process.env.FINNHUB_API_KEY?.trim() || '',
};
