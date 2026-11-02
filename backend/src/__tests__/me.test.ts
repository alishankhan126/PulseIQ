import request from 'supertest';
import app, { start } from '../app';

describe('/api/me routes', () => {
  let token = '';

  beforeAll(async () => {
    await start();
    const signup = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Me Tester', email: 'me-tester@example.com', password: 'password123' });
    token = signup.body.token;
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  it('rejects requests without a token with 401', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/Authentication required/);
  });

  it('returns the profile with a valid token', async () => {
    const res = await request(app).get('/api/me').set(auth());
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('me-tester@example.com');
  });

  describe('PATCH /api/me', () => {
    it('rejects an empty body with 400', async () => {
      const res = await request(app).patch('/api/me').set(auth()).send({});
      expect(res.status).toBe(400);
    });

    it('rejects a short name with 400', async () => {
      const res = await request(app).patch('/api/me').set(auth()).send({ name: 'X' });
      expect(res.status).toBe(400);
    });

    it('updates the name', async () => {
      const res = await request(app).patch('/api/me').set(auth()).send({ name: '  Renamed User  ' });
      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('Renamed User');
    });
  });

  describe('watchlist', () => {
    it('starts empty for a fresh account', async () => {
      const res = await request(app).get('/api/me/watchlist').set(auth());
      expect(res.status).toBe(200);
      expect(res.body.watchlist).toEqual([]);
    });

    it('rejects a missing ticker with 400', async () => {
      const res = await request(app).post('/api/me/watchlist').set(auth()).send({});
      expect(res.status).toBe(400);
    });

    it('adds a ticker uppercased and returns 201', async () => {
      const res = await request(app).post('/api/me/watchlist').set(auth()).send({ ticker: 'aapl' });
      expect(res.status).toBe(201);
      expect(res.body.watchlist).toEqual(['AAPL']);
    });

    it('is idempotent — re-adding returns 200 with the same list', async () => {
      const res = await request(app).post('/api/me/watchlist').set(auth()).send({ ticker: 'AAPL' });
      expect(res.status).toBe(200);
      expect(res.body.watchlist).toEqual(['AAPL']);
    });

    it('removes a ticker case-insensitively', async () => {
      await request(app).post('/api/me/watchlist').set(auth()).send({ ticker: 'NVDA' });
      const res = await request(app).delete('/api/me/watchlist/nvda').set(auth());
      expect(res.status).toBe(200);
      expect(res.body.watchlist).toEqual(['AAPL']);
    });
  });

  describe('alert preferences', () => {
    it('returns the defaults', async () => {
      const res = await request(app).get('/api/me/alert-preferences').set(auth());
      expect(res.status).toBe(200);
      expect(res.body.alertPreferences).toMatchObject({ earnings: true, ipos: true });
    });

    it('rejects unknown keys with 400', async () => {
      const res = await request(app).patch('/api/me/alert-preferences').set(auth()).send({ weather: true });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Unknown alert preference/);
    });

    it('rejects non-boolean values with 400', async () => {
      const res = await request(app).patch('/api/me/alert-preferences').set(auth()).send({ earnings: 'yes' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/must be boolean/);
    });

    it('merges a partial update', async () => {
      const res = await request(app).patch('/api/me/alert-preferences').set(auth()).send({ leadership: true });
      expect(res.status).toBe(200);
      expect(res.body.alertPreferences).toMatchObject({ earnings: true, leadership: true });
    });
  });
});
