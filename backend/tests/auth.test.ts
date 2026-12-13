import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { createTestDatabase, TestDbHandle } from './helpers/testDb';

describe('Auth API (/api/auth)', () => {
  let dbHandle: TestDbHandle;

  beforeEach(() => {
    dbHandle = createTestDatabase();
  });

  afterEach(() => {
    dbHandle.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without passwordHash', async () => {
      const app = createApp(dbHandle.db);

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
        phone: '+1 555 010 1234',
        city: 'Austin',
        interests: ['concert', 'sports'],
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
        phone: '+1 555 010 1234',
        city: 'Austin',
        interests: ['concert', 'sports'],
        whatsappOptIn: true,
        notifyUpcoming: true,
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('registers an admin user when role is explicitly set to admin', async () => {
      const app = createApp(dbHandle.db);

      const res = await request(app).post('/api/auth/register').send({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'AdminPassword123!',
        phone: '+1 555 010 9999',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('admin');
    });

    it('rejects duplicate email registration with 409', async () => {
      const app = createApp(dbHandle.db);

      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
        phone: '+1 555 010 1111',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'alice@example.com',
        password: 'Password123!',
        phone: '+1 555 010 2222',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already/i);
    });

    it('rejects invalid input (short password or invalid email) with 400', async () => {
      const app = createApp(dbHandle.db);

      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
    it('rejects registration when phone number is missing or invalid with 400', async () => {
      const app = createApp(dbHandle.db);

      const res = await request(app).post('/api/auth/register').send({
        name: 'No Phone User',
        email: 'nophone@example.com',
        password: 'Password123!',
        phone: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/phone/i);
    });
  });

  describe('GET /api/auth/me & PUT /api/auth/profile', () => {
    it('fetches and updates customer phone, city, interests, and notification preferences', async () => {
      const app = createApp(dbHandle.db);

      const reg = await request(app).post('/api/auth/register').send({
        name: 'Priya Sharma',
        email: 'priya@example.com',
        password: 'Password123!',
        phone: '+91 98765 43210',
      });
      const token = reg.body.token;

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.phone).toBe('+91 98765 43210');

      const updateRes = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({
          city: 'Mumbai',
          interests: ['concert', 'comedy'],
          whatsappOptIn: true,
          notifyUpcoming: false,
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.user).toMatchObject({
        city: 'Mumbai',
        interests: ['concert', 'comedy'],
        whatsappOptIn: true,
        notifyUpcoming: false,
      });
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns a valid JWT token', async () => {
      const app = createApp(dbHandle.db);

      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'SecretPassword123!',
        phone: '+1 555 010 3333',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'SecretPassword123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'user',
      });
    });

    it('rejects wrong password with 401', async () => {
      const app = createApp(dbHandle.db);

      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'SecretPassword123!',
        phone: '+1 555 010 4444',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects unknown email with 401', async () => {
      const app = createApp(dbHandle.db);

      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(401);
    });
  });
});
