import { Router, Request, Response } from 'express';
import {
  ALERT_PREFERENCE_KEYS,
  AlertPreferences,
  findUserById,
  readAlertPreferences,
  readWatchlist,
  toUserResponse,
  updateUserColumns,
} from '../db/users';
import { execute } from '../db/connection';

const router = Router();

function authenticatedUserId(req: Request, res: Response): string | null {
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ message: 'Authentication required' });
    return null;
  }
  return userId;
}

function loadUser(req: Request, res: Response) {
  const userId = authenticatedUserId(req, res);
  if (!userId) return null;

  const row = findUserById(userId);
  if (!row) {
    res.status(404).json({ message: 'User not found' });
    return null;
  }
  return row;
}

router.get('/', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;
  res.json({ user: toUserResponse(row) });
});

router.patch('/', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;

  const { name, avatar } = (req.body ?? {}) as { name?: unknown; avatar?: unknown };

  if (name === undefined && avatar === undefined) {
    res.status(400).json({ message: 'Nothing to update. Provide name or avatar.' });
    return;
  }

  const fields: Record<string, unknown> = {};

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ message: 'Name must be at least 2 characters' });
      return;
    }
    fields.name = name.trim();
  }

  if (avatar !== undefined) {
    if (avatar !== null && typeof avatar !== 'string') {
      res.status(400).json({ message: 'Avatar must be a string or null' });
      return;
    }
    fields.avatar = avatar;
  }

  updateUserColumns(row.id, fields);
  res.json({ user: toUserResponse(findUserById(row.id) ?? { ...row, ...fields }) });
});

router.get('/watchlist', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;
  res.json({ watchlist: readWatchlist(row) });
});

router.post('/watchlist', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;

  const { ticker } = (req.body ?? {}) as { ticker?: unknown };
  if (typeof ticker !== 'string' || ticker.trim().length === 0) {
    res.status(400).json({ message: 'Ticker is required' });
    return;
  }

  const normalized = ticker.trim().toUpperCase();
  const watchlist = readWatchlist(row);

  if (watchlist.includes(normalized)) {
    res.json({ watchlist });
    return;
  }

  const next = [...watchlist, normalized];
  updateUserColumns(row.id, { watchlist: JSON.stringify(next) });
  res.status(201).json({ watchlist: next });
});

router.delete('/watchlist/:ticker', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;

  const normalized = String(req.params.ticker ?? '').trim().toUpperCase();
  if (!normalized) {
    res.status(400).json({ message: 'Ticker is required' });
    return;
  }

  const watchlist = readWatchlist(row).filter(item => item !== normalized);
  updateUserColumns(row.id, { watchlist: JSON.stringify(watchlist) });
  res.json({ watchlist });
});

router.get('/alert-preferences', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;
  res.json({ alertPreferences: readAlertPreferences(row) });
});

router.patch('/alert-preferences', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;

  const body = (req.body ?? {}) as Record<string, unknown>;
  const unknownKeys = Object.keys(body).filter(key => !ALERT_PREFERENCE_KEYS.includes(key as keyof AlertPreferences));
  if (unknownKeys.length > 0) {
    res.status(400).json({ message: `Unknown alert preference(s): ${unknownKeys.join(', ')}` });
    return;
  }

  const invalidKeys = Object.keys(body).filter(key => typeof body[key] !== 'boolean');
  if (invalidKeys.length > 0) {
    res.status(400).json({ message: `Alert preference(s) must be boolean: ${invalidKeys.join(', ')}` });
    return;
  }

  const alertPreferences: AlertPreferences = {
    ...readAlertPreferences(row),
    ...(body as Partial<AlertPreferences>),
  };

  updateUserColumns(row.id, { alert_preferences: JSON.stringify(alertPreferences) });
  res.json({ alertPreferences });
});

// --- Push device-token registration -----------------------------------------
// Registration is always available; actual delivery requires
// FIREBASE_SERVICE_ACCOUNT on the server (see services/push.ts).

router.post('/device-token', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;

  const { token, platform } = (req.body ?? {}) as { token?: unknown; platform?: unknown };
  if (typeof token !== 'string' || token.trim().length === 0) {
    res.status(400).json({ message: 'Token is required' });
    return;
  }

  const normalized = token.trim();
  const normalizedPlatform = platform === 'ios' ? 'ios' : 'android';

  execute(
    `INSERT INTO device_tokens (token, user_id, platform) VALUES (?, ?, ?)
     ON CONFLICT(token) DO UPDATE SET user_id = excluded.user_id, platform = excluded.platform`,
    [normalized, row.id, normalizedPlatform],
  );

  res.status(201).json({ registered: true, token: normalized, platform: normalizedPlatform });
});

router.delete('/device-token/:token', (req: Request, res: Response) => {
  const row = loadUser(req, res);
  if (!row) return;

  const token = String(req.params.token ?? '').trim();
  if (!token) {
    res.status(400).json({ message: 'Token is required' });
    return;
  }

  execute('DELETE FROM device_tokens WHERE token = ? AND user_id = ?', [token, row.id]);
  res.json({ removed: true });
});

export default router;
