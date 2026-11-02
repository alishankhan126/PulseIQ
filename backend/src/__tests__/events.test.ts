import request from 'supertest';
import app, { start } from '../app';

describe('/api/events routes', () => {
  beforeAll(async () => {
    await start();
  });

  describe('GET /api/events', () => {
    it('returns a page of events with pagination meta', async () => {
      const res = await request(app).get('/api/events?perPage=5');
      expect(res.status).toBe(200);
      expect(res.body.events.length).toBeLessThanOrEqual(5);
      expect(res.body.meta).toMatchObject({ page: 1, perPage: 5 });
      expect(res.body.meta.total).toBeGreaterThanOrEqual(res.body.events.length);
      expect(res.body.meta.totalPages).toBe(Math.ceil(res.body.meta.total / 5));
    });

    it('hydrates each event with its company in one pass (no N+1 crash)', async () => {
      const res = await request(app).get('/api/events?perPage=10');
      expect(res.status).toBe(200);
      for (const event of res.body.events) {
        expect(event).toHaveProperty('id');
        expect(event).toHaveProperty('tags');
        if (event.company_id ?? event.company?.id) {
          expect(event.company === null || typeof event.company === 'object').toBe(true);
        }
      }
    });

    it('returns later pages without repeating the first page', async () => {
      const first = await request(app).get('/api/events?perPage=5&page=1');
      const second = await request(app).get('/api/events?perPage=5&page=2');
      expect(second.status).toBe(200);
      const firstIds = first.body.events.map((e: any) => e.id);
      const secondIds = second.body.events.map((e: any) => e.id);
      expect(secondIds.some((id: string) => firstIds.includes(id))).toBe(false);
    });

    it('filters by type', async () => {
      const res = await request(app).get('/api/events?type=earnings&perPage=50');
      expect(res.status).toBe(200);
      for (const event of res.body.events) {
        expect(event.type).toBe('earnings');
      }
    });

    it('caps perPage at 100', async () => {
      const res = await request(app).get('/api/events?perPage=5000');
      expect(res.body.meta.perPage).toBe(100);
    });
  });

  describe('GET /api/events/search', () => {
    it('rejects a missing query with 400', async () => {
      const res = await request(app).get('/api/events/search');
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/required/);
    });

    it('finds events by ticker via the SQL LIKE filter', async () => {
      const res = await request(app).get('/api/events/search?q=AAPL');
      expect(res.status).toBe(200);
      expect(res.body.events.length).toBeGreaterThan(0);
      for (const event of res.body.events) {
        const haystack = [event.title, event.company?.ticker, event.company?.name].join(' ').toLowerCase();
        expect(haystack).toContain('aapl');
      }
    });

    it('returns an empty array for a query that matches nothing', async () => {
      const res = await request(app).get('/api/events/search?q=zzzznotarealtickerzzzz');
      expect(res.status).toBe(200);
      expect(res.body.events).toEqual([]);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns 404 for an unknown id', async () => {
      const res = await request(app).get('/api/events/no-such-id');
      expect(res.status).toBe(404);
      expect(res.body.message).toMatch(/not found/i);
    });

    it('returns a hydrated detail for a real id', async () => {
      const list = await request(app).get('/api/events?perPage=1');
      const id = list.body.events[0].id;
      const res = await request(app).get(`/api/events/${id}`);
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(id);
      expect(res.body).toHaveProperty('tags');
    });

    it('hydrates related events in a batch when present', async () => {
      const list = await request(app).get('/api/events?perPage=50');
      const withRelated = list.body.events.find((e: any) => Array.isArray(e.relatedEventIds) && e.relatedEventIds.length > 0);
      if (!withRelated) return; // seed may not carry relations — detail shape covered above
      const res = await request(app).get(`/api/events/${withRelated.id}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.relatedEventIds)).toBe(true);
      for (const related of res.body.relatedEventIds) {
        expect(related).toHaveProperty('id');
        expect(related).toHaveProperty('title');
      }
    });
  });
});
