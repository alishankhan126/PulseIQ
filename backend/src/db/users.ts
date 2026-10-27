import { queryOne, execute } from './connection';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password?: string;
  avatar: string | null;
  created_at: string;
  watchlist: string | null;
  alert_preferences: string | null;
}

export interface AlertPreferences {
  earnings: boolean;
  ipos: boolean;
  leadership: boolean;
  dividends: boolean;
  sentiment: boolean;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  createdAt: string;
  watchlist: string[];
  alertPreferences: AlertPreferences;
}

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  earnings: true,
  ipos: true,
  leadership: false,
  dividends: false,
  sentiment: true,
};

export const ALERT_PREFERENCE_KEYS = Object.keys(DEFAULT_ALERT_PREFERENCES) as (keyof AlertPreferences)[];

const BASE_COLUMNS = 'id, name, email, avatar, created_at, watchlist, alert_preferences';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function findUserByEmail(email: string): UserRow | null {
  return queryOne(`SELECT ${BASE_COLUMNS}, password FROM users WHERE email = ?`, [normalizeEmail(email)]);
}

export function findUserById(id: string): UserRow | null {
  return queryOne(`SELECT ${BASE_COLUMNS} FROM users WHERE id = ?`, [id]);
}

export function updateUserColumns(id: string, fields: Record<string, unknown>): void {
  const keys = Object.keys(fields);
  if (keys.length === 0) return;
  const assignments = keys.map(key => `${key} = ?`).join(', ');
  execute(`UPDATE users SET ${assignments} WHERE id = ?`, [...keys.map(key => fields[key]), id]);
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value.length === 0) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function readWatchlist(row: Pick<UserRow, 'watchlist'>): string[] {
  const parsed = parseJson<unknown>(row.watchlist, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === 'string');
}

export function readAlertPreferences(row: Pick<UserRow, 'alert_preferences'>): AlertPreferences {
  const parsed = parseJson<Partial<AlertPreferences>>(row.alert_preferences, {});
  const merged: AlertPreferences = { ...DEFAULT_ALERT_PREFERENCES };
  for (const key of ALERT_PREFERENCE_KEYS) {
    if (typeof parsed[key] === 'boolean') merged[key] = parsed[key] as boolean;
  }
  return merged;
}

export function toUserResponse(row: UserRow): UserResponse {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatar: row.avatar ?? undefined,
    createdAt: row.created_at,
    watchlist: readWatchlist(row),
    alertPreferences: readAlertPreferences(row),
  };
}
