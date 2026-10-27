import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import { env } from '../config/env';
import { execute, queryOne } from '../db/connection';
import {
  DEFAULT_ALERT_PREFERENCES,
  findUserByEmail,
  findUserById,
  normalizeEmail,
  toUserResponse,
} from '../db/users';

const router = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const RESET_CODE_LENGTH = 6;
const RESET_CODE_TTL_MINUTES = 15;

interface ResetUserRow {
  id: string;
  email: string;
  reset_code?: string | null;
  reset_expires_at?: string | null;
}

function findUserForReset(email: string): ResetUserRow | null {
  return queryOne(
    'SELECT id, email, reset_code, reset_expires_at FROM users WHERE email = ?',
    [normalizeEmail(email)],
  ) as ResetUserRow | null;
}

function signToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

router.post('/signup', (req: Request, res: Response) => {
  try {
    const { name, email, password } = (req.body ?? {}) as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
    };

    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ message: 'Name must be at least 2 characters' });
      return;
    }
    if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
      res.status(400).json({ message: 'Enter a valid email address' });
      return;
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
      return;
    }

    const trimmedName = name.trim();
    const normalizedEmail = normalizeEmail(email);

    const existing = findUserByEmail(normalizedEmail);
    if (existing) {
      res.status(409).json({ message: 'Email already registered' });
      return;
    }

    const id = uuid();
    const hashedPassword = bcrypt.hashSync(password, 10);
    const createdAt = new Date().toISOString();

    execute(
      'INSERT INTO users (id, name, email, password, created_at, watchlist, alert_preferences) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, trimmedName, normalizedEmail, hashedPassword, createdAt, '[]', JSON.stringify(DEFAULT_ALERT_PREFERENCES)],
    );

    const row = findUserById(id);
    res.status(201).json({
      token: signToken(id, normalizedEmail),
      user: row
        ? toUserResponse(row)
        : { id, name: trimmedName, email: normalizedEmail, createdAt, watchlist: [], alertPreferences: DEFAULT_ALERT_PREFERENCES },
    });
  } catch (err) {
    console.error('[Auth] Signup error:', err);
    res.status(500).json({ message: 'Signup failed' });
  }
});

router.post('/login', (req: Request, res: Response) => {
  try {
    const { email, password } = (req.body ?? {}) as { email?: unknown; password?: unknown };

    if (typeof email !== 'string' || email.trim().length === 0) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }
    if (typeof password !== 'string' || password.length === 0) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    const row = findUserByEmail(email);
    if (!row?.password) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    if (!bcrypt.compareSync(password, row.password)) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    res.json({ token: signToken(row.id, row.email), user: toUserResponse(row) });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    res.status(500).json({ message: 'Login failed' });
  }
});

router.post('/refresh', (req: Request, res: Response) => {
  try {
    const { token } = (req.body ?? {}) as { token?: unknown };

    if (typeof token !== 'string' || token.length === 0) {
      res.status(400).json({ message: 'Token is required' });
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as { userId?: string };
    const row = decoded.userId ? findUserById(decoded.userId) : null;

    if (!row) {
      res.status(401).json({ message: 'User not found' });
      return;
    }

    res.json({ token: signToken(row.id, row.email), user: toUserResponse(row) });
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
});

router.post('/forgot-password', (req: Request, res: Response) => {
  try {
    const { email } = (req.body ?? {}) as { email?: unknown };

    if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
      res.status(400).json({ message: 'Enter a valid email address' });
      return;
    }

    const row = findUserForReset(email);

    // Always 200 with the same message whether or not the account exists,
    // so the endpoint can't be used to enumerate registered emails.
    const body: { message: string; resetCode?: string } = {
      message: 'If an account exists for that email, a reset code was issued.',
    };

    if (row) {
      const code = crypto.randomInt(0, 10 ** RESET_CODE_LENGTH).toString().padStart(RESET_CODE_LENGTH, '0');
      const expiresAt = new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60_000).toISOString();

      // Plain storage is acceptable here: the code lives 15 minutes and
      // anyone who can read this local SQLite file already owns the app.
      execute('UPDATE users SET reset_code = ?, reset_expires_at = ? WHERE id = ?', [code, expiresAt, row.id]);

      console.log(`[Auth] Password reset code for ${row.email}: ${code} (valid ${RESET_CODE_TTL_MINUTES}m)`);

      // No email transport is configured in this local build. In dev the
      // code is returned to the client so the flow is completable on-device;
      // a production deployment would email it instead and omit this field.
      if (env.IS_DEV) body.resetCode = code;
    }

    res.json(body);
  } catch (err) {
    console.error('[Auth] Forgot-password error:', err);
    res.status(500).json({ message: 'Could not start password reset' });
  }
});

router.post('/reset-password', (req: Request, res: Response) => {
  try {
    const { email, code, password } = (req.body ?? {}) as {
      email?: unknown;
      code?: unknown;
      password?: unknown;
    };

    if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
      res.status(400).json({ message: 'Enter a valid email address' });
      return;
    }
    if (typeof code !== 'string' || !new RegExp(`^\\d{${RESET_CODE_LENGTH}}$`).test(code)) {
      res.status(400).json({ message: `Enter the ${RESET_CODE_LENGTH}-digit reset code` });
      return;
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
      return;
    }

    const row = findUserForReset(email);
    const notExpired = row?.reset_expires_at
      ? new Date(row.reset_expires_at).getTime() > Date.now()
      : false;

    if (!row?.reset_code || row.reset_code !== code || !notExpired) {
      res.status(400).json({ message: 'Invalid or expired reset code' });
      return;
    }

    execute('UPDATE users SET password = ?, reset_code = NULL, reset_expires_at = NULL WHERE id = ?', [
      bcrypt.hashSync(password, 10),
      row.id,
    ]);

    res.json({ message: 'Password updated — sign in with your new password' });
  } catch (err) {
    console.error('[Auth] Reset-password error:', err);
    res.status(500).json({ message: 'Could not reset password' });
  }
});

export default router;
