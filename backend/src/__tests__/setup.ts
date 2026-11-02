import fs from 'fs';
import os from 'os';
import path from 'path';

// Must run before any application module is imported (setupFiles execute first):
// route the database and cache snapshot directory into a throwaway folder so
// tests can never touch the real ./data/pulseiq.db. Each test file gets a
// fresh directory because setup runs per file.
process.env.NODE_ENV = 'test';

const testDir = path.join(os.tmpdir(), `pulseiq-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
fs.rmSync(testDir, { recursive: true, force: true });
fs.mkdirSync(testDir, { recursive: true });

process.env.DB_PATH = path.join(testDir, 'pulseiq.db');
process.env.CACHE_DIR = path.join(testDir, 'cache');
