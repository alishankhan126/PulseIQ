import crypto from 'crypto';
import request from 'supertest';
import app, { start } from '../app';
import { sendPushToUser } from '../services/push';
import { queryAll } from '../db/connection';

describe('push device-token registration', () => {
  let token = '';

  beforeAll(async () => {
    await start();
    const signup = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Push Tester', email: 'push-tester@example.com', password: 'password123' });
    token = signup.body.token;
  });

  it('rejects registration without auth with 401', async () => {
    const res = await request(app).post('/api/me/device-token').send({ token: 'device-1' });
    expect(res.status).toBe(401);
  });

  it('rejects an empty token with 400', async () => {
    const res = await request(app)
      .post('/api/me/device-token')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Token is required/);
  });

  it('registers a token and normalizes the platform', async () => {
    const res = await request(app)
      .post('/api/me/device-token')
      .set('Authorization', `Bearer ${token}`)
      .send({ token: 'device-abc', platform: 'ios' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ registered: true, token: 'device-abc', platform: 'ios' });

    const rows = queryAll('SELECT user_id, platform FROM device_tokens WHERE token = ?', ['device-abc']);
    expect(rows).toHaveLength(1);
    expect(rows[0].platform).toBe('ios');
  });

  it('is idempotent — re-registering moves the token, does not duplicate it', async () => {
    await request(app)
      .post('/api/me/device-token')
      .set('Authorization', `Bearer ${token}`)
      .send({ token: 'device-abc', platform: 'android' });
    const rows = queryAll('SELECT platform FROM device_tokens WHERE token = ?', ['device-abc']);
    expect(rows).toHaveLength(1);
    expect(rows[0].platform).toBe('android');
  });

  it('removes a token', async () => {
    const res = await request(app)
      .delete('/api/me/device-token/device-abc')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const rows = queryAll('SELECT token FROM device_tokens WHERE token = ?', ['device-abc']);
    expect(rows).toHaveLength(0);
  });
});

describe('sendPushToUser', () => {
  beforeAll(async () => {
    await start();
  });

  afterEach(() => {
    delete process.env.FIREBASE_SERVICE_ACCOUNT;
    jest.restoreAllMocks();
  });

  it('returns 0 without configured Firebase credentials (never fakes a send)', async () => {
    expect(process.env.FIREBASE_SERVICE_ACCOUNT ?? '').toBe('');
    const sent = await sendPushToUser('any-user', 'Title', 'Body');
    expect(sent).toBe(0);
  });

  it('posts every registered token to FCM and counts the accepted sends', async () => {
    // Real RSA key so the RS256 service-account JWT actually signs.
    const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
      project_id: 'demo-project',
      client_email: 'demo@demo.iam.gserviceaccount.com',
      private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    });

    const signup = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'FCM User', email: 'fcm-user@example.com', password: 'password123' });
    const userId = signup.body.user.id;
    await request(app)
      .post('/api/me/device-token')
      .set('Authorization', `Bearer ${signup.body.token}`)
      .send({ token: 'fcm-token-1' });

    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ access_token: 'ya29.test' }) } as any)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ name: 'projects/demo-project/messages/1' }) } as any);

    const sent = await sendPushToUser(userId, 'Earnings today', 'AAPL reports results');

    expect(sent).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // 1) OAuth token exchange, 2) FCM send to the registered token.
    expect(String(fetchMock.mock.calls[0][0])).toContain('oauth2.googleapis.com/token');
    expect(String(fetchMock.mock.calls[1][0])).toContain('fcm.googleapis.com/v1/projects/demo-project/messages:send');
    const sendOptions = fetchMock.mock.calls[1][1] as { headers: Record<string, string>; body: string };
    expect(String(sendOptions.headers.Authorization)).toContain('Bearer ya29.test');
    expect(String(sendOptions.body)).toContain('fcm-token-1');
  });

  it('prunes tokens FCM reports as invalid (404)', async () => {
    const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
      project_id: 'demo-project',
      client_email: 'demo@demo.iam.gserviceaccount.com',
      private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    });

    const signup = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'FCM Prune', email: 'fcm-prune@example.com', password: 'password123' });
    const userId = signup.body.user.id;
    await request(app)
      .post('/api/me/device-token')
      .set('Authorization', `Bearer ${signup.body.token}`)
      .send({ token: 'stale-token' });

    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ access_token: 'ya29.test' }) } as any)
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => JSON.stringify({ error: { message: 'Requested entity was not found.' } }),
        json: async () => ({}),
      } as any);

    const sent = await sendPushToUser(userId, 'Title', 'Body');
    expect(sent).toBe(0);
    const rows = queryAll('SELECT token FROM device_tokens WHERE token = ?', ['stale-token']);
    expect(rows).toHaveLength(0);
  });
});
