import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { createTestDatabase, TestDbHandle } from './helpers/testDb';

describe('Bookings & Seats API', () => {
  let dbHandle: TestDbHandle;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    dbHandle = createTestDatabase();
    const app = createApp(dbHandle.db);

    adminToken = (
      await request(app).post('/api/auth/register').send({
        name: 'Admin',
        email: 'admin@book.com',
        password: 'Password123!',
        phone: '+1 555 010 0001',
        role: 'admin',
      })
    ).body.token;

    userToken = (
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@book.com',
        password: 'Password123!',
        phone: '+1 555 010 0002',
      })
    ).body.token;

    otherUserToken = (
      await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@book.com',
        password: 'Password123!',
        phone: '+1 555 010 0003',
      })
    ).body.token;
  });

  afterEach(() => {
    dbHandle.cleanup();
  });

  it('books tickets, calculates totalPrice, and decrements seatsAvailable', async () => {
    const app = createApp(dbHandle.db);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-1',
        name: 'Live Gala',
        venue: 'City Hall',
        category: 'concert',
        dateTime: futureDate(7),
        ticketPrice: 45,
        seatsAvailable: 10,
      });
    const eventId = eventRes.body.event.id;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking).toMatchObject({
      eventId,
      tickets: 3,
      totalPrice: 135,
      status: 'confirmed',
    });

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsRes.body.events[0].seatsAvailable).toBe(7);
  });

  it('rejects invalid ticket counts (0, negative, decimal, exceeding available) without changing seats', async () => {
    const app = createApp(dbHandle.db);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-2',
        name: 'Limited Show',
        venue: 'Studio',
        category: 'theatre',
        dateTime: futureDate(7),
        ticketPrice: 50,
        seatsAvailable: 5,
      });
    const eventId = eventRes.body.event.id;

    for (const badTickets of [0, -2, 1.5, 6]) {
      const res = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: badTickets });
      expect(res.status).toBe(400);
    }

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsRes.body.events[0].seatsAvailable).toBe(5);
  });

  it('rejects booking a past event', async () => {
    const app = createApp(dbHandle.db);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-BOOK',
        name: 'Old Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: pastDate(1),
        ticketPrice: 50,
        seatsAvailable: 20,
      });

    const res = await request(app)
      .post(`/api/events/${eventRes.body.event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/past|started/i);
  });

  it('allows admin to add seats and denies regular user', async () => {
    const app = createApp(dbHandle.db);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SEATS-1',
        name: 'Tech Talk',
        venue: 'Auditorium',
        category: 'conference',
        dateTime: futureDate(5),
        ticketPrice: 20,
        seatsAvailable: 10,
      });
    const eventId = eventRes.body.event.id;

    const userAttempt = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });
    expect(userAttempt.status).toBe(403);

    const adminAttempt = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(adminAttempt.status).toBe(200);
    expect(adminAttempt.body.event.seatsAvailable).toBe(60);
  });

  it('lists logged-in user bookings and handles cancellation rules', async () => {
    const app = createApp(dbHandle.db);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CANCEL-1',
        name: 'Comedy Night',
        venue: 'Club',
        category: 'theatre',
        dateTime: futureDate(10),
        ticketPrice: 30,
        seatsAvailable: 20,
      });
    const eventId = eventRes.body.event.id;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.booking.id;

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);
    expect(myBookings.body.bookings[0].eventCode).toBe('CANCEL-1');

    // Another user cannot cancel Alice's booking
    const otherCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(otherCancel.status).toBe(403);

    // Alice cancels her booking
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    // Seats are restored
    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsRes.body.events[0].seatsAvailable).toBe(20);

    // Cannot cancel twice
    const doubleCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(doubleCancel.status).toBe(400);
    expect(doubleCancel.body.error).toMatch(/already cancelled/i);
  });

  it('prevents cancelling a booking after the event has started', async () => {
    const app = createApp(dbHandle.db);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'STARTED-1',
        name: 'About to Start',
        venue: 'Hall',
        category: 'concert',
        dateTime: futureDate(2),
        ticketPrice: 40,
        seatsAvailable: 10,
      });
    const eventId = eventRes.body.event.id;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    // Move event dateTime into the past via admin update
    await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dateTime: pastDate(1) });

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(400);
    expect(cancelRes.body.error).toMatch(/started/i);
  });

  it('prevents overselling when two users book the last seats concurrently', async () => {
    const app = createApp(dbHandle.db);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CONC-1',
        name: 'Final 3 Seats Show',
        venue: 'Intimate Club',
        category: 'concert',
        dateTime: futureDate(4),
        ticketPrice: 90,
        seatsAvailable: 3,
      });
    const eventId = eventRes.body.event.id;

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 2 }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 400]);

    const eventsRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsRes.body.events[0].seatsAvailable).toBe(1);
  });
});
