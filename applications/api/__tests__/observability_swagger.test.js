import request from 'supertest';
import app from '../src/app.js';
import { setupTestDatabase } from './helpers/testHelper.js';
import { runSeeder } from '../src/seeders/initialSeed.js';
import { sequelize } from '../src/models/index.js';
import { DEFAULT_SEED_PASSWORD, DEFAULT_SEED_USERS } from '../src/constants/index.js';

function assertSixKeyEnvelope(body, expectedSuccess) {
  expect(Object.keys(body).sort()).toEqual([
    'data',
    'error',
    'message',
    'meta',
    'requestId',
    'success',
  ]);
  expect(body.success).toBe(expectedSuccess);
  expect(typeof body.message).toBe('string');
  expect(typeof body.requestId).toBe('string');
  if (expectedSuccess) {
    expect(body.error).toBeNull();
  } else {
    expect(body.data).toBeNull();
    expect(body.error).toEqual(expect.objectContaining({ code: expect.any(String) }));
  }
}

describe('Observability, 5 Default Users, Refresh Auth, DELETE 200 & OpenAPI 3.0', () => {
  beforeAll(async () => {
    await setupTestDatabase();
    await runSeeder();
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('seeds all 5 mandatory default users and authenticates each with email and password 123', async () => {
    for (const seedUser of DEFAULT_SEED_USERS) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: seedUser.email, password: DEFAULT_SEED_PASSWORD });

      expect(res.status).toBe(200);
      expect(res.headers['x-request-id']).toBeTruthy();
      assertSixKeyEnvelope(res.body, true);
      expect(res.body.data.user.email).toBe(seedUser.email);
      expect(res.body.data.user.role).toBe(seedUser.role);
      expect(res.body.data.tokens.accessToken).toBeTruthy();
      expect(res.body.data.tokens.refreshToken).toBeTruthy();
    }
  });

  it('supports token refresh, logout, and enforces ADMIN-only RBAC on /monitoring & /activities', async () => {
    // Public endpoints
    for (const path of ['/api/v1/health', '/api/v1/version', '/api/v1/public']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      expect(res.headers['x-request-id']).toBeTruthy();
      assertSixKeyEnvelope(res.body, true);
    }

    // Unauthenticated -> 401
    const unauthMon = await request(app).get('/api/v1/monitoring');
    expect(unauthMon.status).toBe(401);
    assertSixKeyEnvelope(unauthMon.body, false);

    // Non-admin (cashier dino@mail.com) -> 403
    const cashierLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'dino@mail.com', password: DEFAULT_SEED_PASSWORD });
    const cashierToken = cashierLogin.body.data.tokens.accessToken;

    const forbiddenMon = await request(app)
      .get('/api/v1/monitoring')
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(forbiddenMon.status).toBe(403);
    assertSixKeyEnvelope(forbiddenMon.body, false);

    const forbiddenAct = await request(app)
      .get('/api/v1/activities')
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(forbiddenAct.status).toBe(403);
    assertSixKeyEnvelope(forbiddenAct.body, false);

    // Admin (tests@mail.com) -> 200 on /monitoring, /activities, /auth/refresh, /auth/logout
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'tests@mail.com', password: DEFAULT_SEED_PASSWORD });
    const { accessToken, refreshToken } = adminLogin.body.data.tokens;

    const monRes = await request(app)
      .get('/api/v1/monitoring')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(monRes.status).toBe(200);
    assertSixKeyEnvelope(monRes.body, true);
    expect(monRes.body.data.database.status).toBe('up');
    expect(monRes.body.data.database.counts.users).toBeGreaterThanOrEqual(5);

    const actRes = await request(app)
      .get('/api/v1/activities?page=1&limit=5')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(actRes.status).toBe(200);
    assertSixKeyEnvelope(actRes.body, true);
    expect(Array.isArray(actRes.body.data)).toBe(true);
    expect(actRes.body.meta.pagination).toEqual(
      expect.objectContaining({
        page: 1,
        limit: 5,
        hasPrevPage: false,
      }),
    );

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });
    expect(refreshRes.status).toBe(200);
    assertSixKeyEnvelope(refreshRes.body, true);
    expect(refreshRes.body.data.tokens.accessToken).toBeTruthy();

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${refreshRes.body.data.tokens.accessToken}`);
    expect(logoutRes.status).toBe(200);
    assertSixKeyEnvelope(logoutRes.body, true);
    expect(logoutRes.body.data).toBeNull();
  });

  it('returns HTTP 200 with data: null on DELETE and 6-key error envelope on 404', async () => {
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@mail.com', password: DEFAULT_SEED_PASSWORD });
    const token = adminLogin.body.data.tokens.accessToken;

    const created = await request(app)
      .post('/api/v1/brands')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Brand Delete Check', origin: 'Indonesia' });
    expect(created.status).toBe(201);
    assertSixKeyEnvelope(created.body, true);

    const deleted = await request(app)
      .delete(`/api/v1/brands/${created.body.data.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);
    assertSixKeyEnvelope(deleted.body, true);
    expect(deleted.body.data).toBeNull();

    const notFound = await request(app).get('/api/v1/route-tidak-ada');
    expect(notFound.status).toBe(404);
    assertSixKeyEnvelope(notFound.body, false);
    expect(notFound.body.error.code).toBe('NOT_FOUND');
  });

  it('exposes complete OpenAPI 3.0.3 request and 6-key response schemas at GET /api/docs.json', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    const doc = res.body;
    expect(doc.openapi).toBe('3.0.3');
    const paths = Object.entries(doc.paths || {});
    expect(paths.length).toBeGreaterThanOrEqual(50);
    expect(Object.keys(doc.components?.schemas || {}).length).toBeGreaterThanOrEqual(45);
    expect(doc.components?.schemas?.GenericRecord).toBeUndefined();

    const mutating = new Set(['post', 'put', 'patch']);
    const noBodyMutatingPaths = new Set(['/auth/logout', '/purchases/{id}/pay', '/backup']);
    for (const [pathKey, methods] of paths) {
      for (const [method, op] of Object.entries(methods)) {
        const responseKeys = Object.keys(op.responses || {});
        expect(responseKeys.length).toBeGreaterThan(0);
        for (const statusCode of responseKeys) {
          const schema = op.responses[statusCode]?.content?.['application/json']?.schema;
          expect(schema).toBeDefined();
        }
        if (mutating.has(method) && !noBodyMutatingPaths.has(pathKey)) {
          const reqSchema = op.requestBody?.content?.['application/json']?.schema;
          expect(reqSchema).toBeDefined();
        }
      }
    }
  });
});
