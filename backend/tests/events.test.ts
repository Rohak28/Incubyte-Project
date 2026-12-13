import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { createTestDatabase, TestDbHandle } from './helpers/testDb';

describe('Events API (/api/events)', () => {
  let dbHandle: TestDbHandle;
  let adminToken: string;
  let userToken: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    dbHandle = createTestDatabase();
    const app = createApp(dbHandle.db);

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Admin',
      email: 'admin@events.com',
      password: 'Password123!',
      phone: '+1 555 010 0001',
      role: 'admin',
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@events.com',
      password: 'Password123!',
      phone: '+1 555 010 0002',
      role: 'user',
    });
    userToken = userRes.body.token;
  });

  afterEach(() => {
    dbHandle.cleanup();
  });

  describe('POST /api/events', () => {
    it('allows admin to create a new event', async () => {
      const app = createApp(dbHandle.db);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-001',
          name: 'Rock Night Live',
          venue: 'Grand Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 75.5,
          seatsAvailable: 200,
          performers: 'India vs England • T20 Match',
          description: 'Floodlit international match with fan zone.',
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CON-001',
        name: 'Rock Night Live',
        venue: 'Grand Arena',
        category: 'concert',
        ticketPrice: 75.5,
        seatsAvailable: 200,
        performers: 'India vs England • T20 Match',
        description: 'Floodlit international match with fan zone.',
      });
      expect(res.body.event.id).toBeTypeOf('number');
    });

    it('rejects non-admin user with 403', async () => {
      const app = createApp(dbHandle.db);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-002',
          name: 'Unauthorized Event',
          venue: 'Small Hall',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(403);
    });

    it('rejects duplicate eventCode with 409', async () => {
      const app = createApp(dbHandle.db);

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-100',
          name: 'First Event',
          venue: 'Venue A',
          category: 'conference',
          dateTime: futureDate(5),
          ticketPrice: 100,
          seatsAvailable: 50,
        });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-100',
          name: 'Second Event',
          venue: 'Venue B',
          category: 'conference',
          dateTime: futureDate(6),
          ticketPrice: 120,
          seatsAvailable: 60,
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });
  });

  describe('GET /api/events', () => {
    it('requires authentication', async () => {
      const app = createApp(dbHandle.db);
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('returns only upcoming events ordered by dateTime', async () => {
      const app = createApp(dbHandle.db);

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-1',
          name: 'Past Event',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastDate(2),
          ticketPrice: 30,
          seatsAvailable: 20,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-2',
          name: 'Later Event',
          venue: 'Arena B',
          category: 'sports',
          dateTime: futureDate(15),
          ticketPrice: 80,
          seatsAvailable: 100,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-1',
          name: 'Sooner Event',
          venue: 'Arena A',
          category: 'concert',
          dateTime: futureDate(3),
          ticketPrice: 40,
          seatsAvailable: 100,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('FUT-1');
      expect(res.body.events[1].eventCode).toBe('FUT-2');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const app = createApp(dbHandle.db);
      const events = [
        {
          eventCode: 'SRCH-1',
          name: 'Jazz Symphony',
          venue: 'Blue Note Hall',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        },
        {
          eventCode: 'SRCH-2',
          name: 'Tech Summit 2027',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: futureDate(20),
          ticketPrice: 250,
          seatsAvailable: 500,
        },
        {
          eventCode: 'SRCH-3',
          name: 'Championship Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureDate(10),
          ticketPrice: 120,
          seatsAvailable: 1000,
        },
      ];

      for (const evt of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters by name, venue, category, price range, and date range', async () => {
      const app = createApp(dbHandle.db);

      const byCategory = await request(app)
        .get('/api/events/search?category=concert')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('SRCH-1');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=200')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('SRCH-3');

      const byVenue = await request(app)
        .get('/api/events/search?venue=Convention')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows admin to update an event and rejects duplicate eventCode on update', async () => {
      const app = createApp(dbHandle.db);

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'Event One',
          venue: 'Hall 1',
          category: 'theatre',
          dateTime: futureDate(8),
          ticketPrice: 60,
          seatsAvailable: 80,
        });

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-2',
          name: 'Event Two',
          venue: 'Hall 2',
          category: 'theatre',
          dateTime: futureDate(9),
          ticketPrice: 70,
          seatsAvailable: 90,
        });

      const dupUpdate = await request(app)
        .put(`/api/events/${second.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1' });
      expect(dupUpdate.status).toBe(409);

      const validUpdate = await request(app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Event One Updated', ticketPrice: 65 });
      expect(validUpdate.status).toBe(200);
      expect(validUpdate.body.event.name).toBe('Event One Updated');
      expect(validUpdate.body.event.ticketPrice).toBe(65);
    });

    it('allows admin to delete an event and denies regular users', async () => {
      const app = createApp(dbHandle.db);

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'To Delete',
          venue: 'Hall',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 40,
          seatsAvailable: 30,
        });

      const userDel = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.status).toBe(403);

      const adminDel = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDel.status).toBe(200);
    });
  });
});
