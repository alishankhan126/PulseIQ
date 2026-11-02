import request from 'supertest';
import app, { start } from '../app';

describe('auth routes', () => {
  beforeAll(async () => {
    await start();
  });

  describe('POST /api/auth/signup', () => {
    it('rejects a short name with 400', async () => {
      const res = await request(app).post('/api/auth/signup').send({ name: 'A', email: 'a@b.co', password: 'password123' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/at least 2 characters/);
    });

    it('rejects an invalid email with 400', async () => {
      const res = await request(app).post('/api/auth/signup').send({ name: 'Ada Lovelace', email: 'not-an-email', password: 'password123' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/valid email/);
    });

    it('rejects a short password with 400', async () => {
      const res = await request(app).post('/api/auth/signup').send({ name: 'Ada Lovelace', email: 'ada@b.co', password: 'short' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/at least 8 characters/);
    });

    it('creates an account and returns a token + user', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: '  Ada Lovelace  ', email: 'Ada@Example.COM', password: 'password123' });
      expect(res.status).toBe(201);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user.email).toBe('ada@example.com'); // normalized
      expect(res.body.user.name).toBe('Ada Lovelace'); // trimmed
      expect(res.body.user.watchlist).toEqual([]);
    });

    it('rejects a duplicate email with 409', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Ada Again', email: 'ada@example.com', password: 'password123' });
      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already registered/);
    });
  });

  describe('POST /api/auth/login', () => {
    it('rejects missing credentials with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({});
      expect(res.status).toBe(400);
    });

    it('rejects an unknown email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'password123' });
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Invalid email or password/);
    });

    it('rejects a wrong password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'ada@example.com', password: 'wrong-password' });
      expect(res.status).toBe(401);
    });

    it('logs in with correct credentials and normalizes the email', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: '  ADA@example.com ', password: 'password123' });
      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user.email).toBe('ada@example.com');
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('rejects a missing token with 400', async () => {
      const res = await request(app).post('/api/auth/refresh').send({});
      expect(res.status).toBe(400);
    });

    it('rejects a garbage token with 401', async () => {
      const res = await request(app).post('/api/auth/refresh').send({ token: 'not.a.jwt' });
      expect(res.status).toBe(401);
    });

    it('issues a fresh token for a valid one', async () => {
      const login = await request(app).post('/api/auth/login').send({ email: 'ada@example.com', password: 'password123' });
      const res = await request(app).post('/api/auth/refresh').send({ token: login.body.token });
      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user.email).toBe('ada@example.com');
    });
  });

  describe('password reset flow', () => {
    it('always answers 200 with the same message whether or not the account exists', async () => {
      const existing = await request(app).post('/api/auth/forgot-password').send({ email: 'ada@example.com' });
      const missing = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
      expect(existing.status).toBe(200);
      expect(missing.status).toBe(200);
      expect(existing.body.message).toBe(missing.body.message);
      // Dev build surfaces the code for the existing account only.
      expect(existing.body.resetCode).toMatch(/^\d{6}$/);
      expect(missing.body.resetCode).toBeUndefined();
    });

    it('completes the full forgot → reset → login cycle', async () => {
      const forgot = await request(app).post('/api/auth/forgot-password').send({ email: 'ada@example.com' });
      const code = forgot.body.resetCode as string;

      const badCode = await request(app).post('/api/auth/reset-password').send({ email: 'ada@example.com', code: '000000', password: 'newpassword1' });
      expect(badCode.status).toBe(400);

      const reset = await request(app)
        .post('/api/auth/reset-password')
        .send({ email: 'ada@example.com', code, password: 'newpassword1' });
      expect(reset.status).toBe(200);

      const oldPassword = await request(app).post('/api/auth/login').send({ email: 'ada@example.com', password: 'password123' });
      expect(oldPassword.status).toBe(401);

      const newPassword = await request(app).post('/api/auth/login').send({ email: 'ada@example.com', password: 'newpassword1' });
      expect(newPassword.status).toBe(200);
    });

    it('rejects a non-6-digit code with 400', async () => {
      const res = await request(app).post('/api/auth/reset-password').send({ email: 'ada@example.com', code: '123', password: 'newpassword1' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/6-digit/);
    });
  });
});
