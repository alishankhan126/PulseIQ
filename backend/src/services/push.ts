import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { execute, queryAll } from '../db/connection';

/**
 * Server-side push transport (FCM HTTP v1).
 *
 * Registration (`POST /api/me/device-token`) always works; sending activates
 * only when FIREBASE_SERVICE_ACCOUNT contains a Firebase service-account JSON.
 * Without it, sends log and return 0 — the endpoint is never fake, the
 * transport is simply unconfigured in this local build.
 */

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

function serviceAccount(): ServiceAccount | null {
  // Read lazily so tests can toggle process.env; env.ts snapshot is the fallback.
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT || env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ServiceAccount;
    if (parsed.project_id && parsed.client_email && parsed.private_key) return parsed;
    console.warn('[Push] FIREBASE_SERVICE_ACCOUNT is missing required fields');
    return null;
  } catch (error) {
    console.warn('[Push] FIREBASE_SERVICE_ACCOUNT is not valid JSON:', error);
    return null;
  }
}

/** Exchanges the service account's RS256-signed JWT for an OAuth2 access token. */
async function accessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    {
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    },
    sa.private_key,
    { algorithm: 'RS256' },
  );

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${encodeURIComponent(assertion)}`,
  });
  if (!response.ok) {
    throw new Error(`OAuth token exchange failed with status ${response.status}`);
  }
  const json = (await response.json()) as { access_token: string };
  return json.access_token;
}

/**
 * Sends a notification to every registered device of a user.
 * Returns the number of accepted sends. Unregistered/invalid tokens are
 * pruned so they stop failing on every future send.
 */
export async function sendPushToUser(userId: string, title: string, body: string): Promise<number> {
  const sa = serviceAccount();
  if (!sa) {
    console.log('[Push] FIREBASE_SERVICE_ACCOUNT not configured — send skipped (registration still works)');
    return 0;
  }

  const rows = queryAll('SELECT token FROM device_tokens WHERE user_id = ?', [userId]) as { token: string }[];
  if (rows.length === 0) return 0;

  const bearer = await accessToken(sa);
  let sent = 0;

  for (const { token } of rows) {
    const response = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bearer}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: { token, notification: { title, body } } }),
    });

    if (response.ok) {
      sent++;
      continue;
    }

    const text = await response.text();
    if (response.status === 404 || response.status === 400) {
      // FCM says the token is gone or malformed — drop it.
      execute('DELETE FROM device_tokens WHERE token = ?', [token]);
    }
    console.warn(`[Push] send failed (${response.status}): ${text}`);
  }

  return sent;
}
