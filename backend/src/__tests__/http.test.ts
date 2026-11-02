import request from 'supertest';
import app, { start } from '../app';

describe('HTTP surface', () => {
  beforeAll(async () => {
    await start();
  });

  it('answers unknown paths with a JSON 404 (not Express HTML)', async () => {
    const res = await request(app).get('/api/definitely-not-a-route');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ message: 'Not found' });
  });

  it('answers a non-API unknown path with the same JSON 404', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Not found' });
  });

  it('turns a malformed JSON body into 400, not 500', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "a@b.c", ');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid JSON payload');
  });

  it('attaches draft-7 RateLimit headers to API responses', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['ratelimit']).toBeDefined();
  });

  it('sets helmet security headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
  });
});
