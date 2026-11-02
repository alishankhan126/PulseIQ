import request from 'supertest';
import app, { start } from '../app';

describe('GET /api/health', () => {
  beforeAll(async () => {
    await start();
  });

  it('returns 200 with status ok and an ISO timestamp', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(new Date(res.body.timestamp).toString()).not.toBe('Invalid Date');
  });
});
