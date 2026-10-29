#!/usr/bin/env node
/**
 * Rewrites API_BASE_URL in .env with the machine's current LAN IPv4 address.
 *
 * Why: the app connects to the backend at http://<PC-LAN-IP>:3001/api.
 * Windows assigns that IP by DHCP lease, so it changes over time and the app
 * then fails with "Unable to refresh ... Showing cached data." banners.
 *
 * Usage:
 *   node scripts/set-backend-host.js                  # detect LAN IP (default port 3001)
 *   node scripts/set-backend-host.js --host localhost  # emulator / on-this-machine
 *   node scripts/set-backend-host.js --host 10.0.2.2   # Android emulator -> host PC
 *   node scripts/set-backend-host.js --port 3001 --host 192.168.0.110
 *
 * After running, restart Metro (or press r) so react-native-dotenv re-reads .env.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const ENV_PATH = path.join(__dirname, '..', '.env');
const ENV_EXAMPLE_PATH = path.join(__dirname, '..', '.env.example');
const DEFAULT_PORT = 3001;

function parseArgs(argv) {
  const args = { host: null, port: DEFAULT_PORT };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--host' && argv[i + 1]) {
      args.host = argv[i + 1];
      i += 1;
    } else if (arg === '--port' && argv[i + 1]) {
      args.port = Number(argv[i + 1]);
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/set-backend-host.js [--host <ip-or-hostname>] [--port <number>]'
      );
      process.exit(0);
    } else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(1);
    }
  }
  if (args.port !== null && (!Number.isInteger(args.port) || args.port <= 0)) {
    console.error(`Invalid --port value: ${args.port}`);
    process.exit(1);
  }
  return args;
}

function detectLanIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family !== 'IPv4' || entry.internal) continue;
      candidates.push(entry.address);
    }
  }
  if (candidates.length === 0) return null;

  // Prefer typical home/office LAN ranges, in order of likelihood.
  const priority = [/^192\.168\./, /^10\./, /^172\.(1[6-9]|2\d|3[01])\./];
  for (const pattern of priority) {
    const match = candidates.find(address => pattern.test(address));
    if (match) return match;
  }
  return candidates[0];
}

function readEnvContents() {
  if (fs.existsSync(ENV_PATH)) {
    return fs.readFileSync(ENV_PATH, 'utf8');
  }
  if (fs.existsSync(ENV_EXAMPLE_PATH)) {
    console.warn(`.env not found — creating it from .env.example`);
    return fs.readFileSync(ENV_EXAMPLE_PATH, 'utf8');
  }
  return 'APP_ENV=development\nAPI_BASE_URL=\nAPI_KEY=\nSENTRY_DSN=\n';
}

function upsertApiBaseUrl(contents, url) {
  const line = `API_BASE_URL=${url}`;
  if (/^API_BASE_URL=.*$/m.test(contents)) {
    return { contents: contents.replace(/^API_BASE_URL=.*$/m, line), changed: true };
  }
  const separator = contents.length === 0 || contents.endsWith('\n') ? '' : '\n';
  return { contents: `${contents}${separator}${line}\n`, changed: false };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const host = args.host || detectLanIp();

  if (!host) {
    console.error(
      'No non-internal IPv4 address found. Pass one explicitly:\n' +
        '  node scripts/set-backend-host.js --host <your-pc-lan-ip>'
    );
    process.exit(1);
  }

  const url = `http://${host}:${args.port}/api`;
  const previous = /(^|\n)API_BASE_URL=(.*)$/m.exec(fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, 'utf8') : '');
  const previousValue = previous ? previous[2] : '(not set)';

  const { contents } = upsertApiBaseUrl(readEnvContents(), url);
  fs.writeFileSync(ENV_PATH, contents, 'utf8');

  console.log(`API_BASE_URL updated in .env`);
  console.log(`  old: ${previousValue}`);
  console.log(`  new: ${url}`);
  console.log('');
  console.log('Next: restart Metro (or press r) so react-native-dotenv re-reads .env.');
  if (!args.host) {
    console.log('(IP detected from this machine — re-run this script if it changes again.)');
  }
}

main();
