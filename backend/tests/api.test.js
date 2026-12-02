import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-vitest-1234567890';
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/heritage_route_test?schema=public';
}
if (!process.env.DIRECT_URL) {
  process.env.DIRECT_URL = process.env.DATABASE_URL;
}

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/prisma.js');
const { runSeed } = await import('../prisma/seed.js');

const app = createApp();

let touristToken = '';
let adminToken = '';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2S8AAAAASUVORK5CYII=',
  'base64'
);

beforeAll(async () => {
  await prisma.$connect();

  // Clean tables in dependency order for isolated test run
  await prisma.analyticsEvent.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.favourite.deleteMany();
  await prisma.media.deleteMany();
  await prisma.translation.deleteMany();
  await prisma.aRContent.deleteMany();
  await prisma.timelineEvent.deleteMany();
  await prisma.routeStop.deleteMany();
  await prisma.route.deleteMany();
  await prisma.destinationImage.deleteMany();
  await prisma.destination.deleteMany();
  await prisma.language.deleteMany();
  await prisma.user.deleteMany();

  await runSeed();

  const adminHash = await bcrypt.hash('TestAdmin!2026', 10);
  await prisma.user.upsert({
    where: { email: 'testadmin@heritageroute.test' },
    update: { role: 'admin', passwordHash: adminHash },
    create: {
      name: 'Test Admin',
      email: 'testadmin@heritageroute.test',
      passwordHash: adminHash,
      role: 'admin',
    },
  });

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'testadmin@heritageroute.test', password: 'TestAdmin!2026' });
  expect(adminLogin.status).toBe(200);
  adminToken = adminLogin.body.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('System & Docs', () => {
  it('GET /api/health returns ok status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.time).toBeTruthy();
  });

  it('GET /api/docs.json serves OpenAPI spec', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
  });
});

describe('Auth endpoints', () => {
  it('registers a tourist, prevents duplicate email, logs in, and returns /auth/me', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user).toMatchObject({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      role: 'tourist',
    });
    expect(reg.body.user.passwordHash).toBeUndefined();
    touristToken = reg.body.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Aarav Duplicate',
      email: 'aarav@example.com',
      password: 'Password123',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.message).toBe('An account with this email already exists.');

    const badPass = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'WrongPassword',
    });
    expect(badPass.status).toBe(401);
    expect(badPass.body.message).toBe('Incorrect email or password.');

    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123',
    });
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body.message).toBe('Incorrect email or password.');

    const login = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'Password123',
    });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${touristToken}`);
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      role: 'tourist',
      preferredLang: 'en',
    });
  });
});

describe('Public Destinations & Routes', () => {
  it('returns all 32 seeded destinations matching exact frontend shape', async () => {
    const res = await request(app).get('/api/destinations');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(32);

    const taj = res.body.find((d) => d.id === 'taj-mahal');
    expect(taj).toBeDefined();
    expect(Object.keys(taj).sort()).toEqual(
      ['attribution', 'category', 'city', 'gallery', 'id', 'image', 'lat', 'lng', 'name', 'region', 'significance', 'state', 'summary'].sort()
    );
  });

  it('supports region filter, search q, and pagination', async () => {
    const north = await request(app).get('/api/destinations').query({ region: 'North India' });
    expect(north.status).toBe(200);
    expect(north.body.length).toBe(6);
    expect(north.body.every((d) => d.region === 'North India')).toBe(true);

    const search = await request(app).get('/api/destinations').query({ q: 'Jaipur' });
    expect(search.status).toBe(200);
    expect(search.body.map((d) => d.id)).toEqual(expect.arrayContaining(['hawa-mahal', 'amer-fort']));

    const paged = await request(app).get('/api/destinations').query({ page: 1, limit: 5 });
    expect(paged.status).toBe(200);
    expect(paged.body.items.length).toBe(5);
    expect(paged.body.total).toBe(32);
  });

  it('returns destination details, routes, and enabled languages', async () => {
    const detail = await request(app).get('/api/destinations/taj-mahal');
    expect(detail.status).toBe(200);
    expect(detail.body.id).toBe('taj-mahal');
    expect(detail.body.timelineCount).toBe(0);
    expect(detail.body.arAvailable).toBe(false);

    const routes = await request(app).get('/api/routes');
    expect(routes.status).toBe(200);
    expect(routes.body.length).toBeGreaterThanOrEqual(3);
    expect(routes.body[0].stops[0].destination).toBeDefined();

    const langs = await request(app).get('/api/languages');
    expect(langs.status).toBe(200);
    expect(langs.body.map((l) => l.code)).toContain('en');
  });
});

describe('Tourist Profile, Favourites & Visited', () => {
  it('toggles favourites and visited landmarks and updates profile', async () => {
    const addFav = await request(app)
      .post('/api/destinations/taj-mahal/favourite')
      .set('Authorization', `Bearer ${touristToken}`);
    expect(addFav.status).toBe(201);

    const favs = await request(app)
      .get('/api/profile/favourites')
      .set('Authorization', `Bearer ${touristToken}`);
    expect(favs.status).toBe(200);
    expect(favs.body.map((d) => d.id)).toContain('taj-mahal');

    const delFav = await request(app)
      .delete('/api/destinations/taj-mahal/favourite')
      .set('Authorization', `Bearer ${touristToken}`);
    expect(delFav.status).toBe(200);

    const addVisit = await request(app)
      .post('/api/destinations/red-fort/visited')
      .set('Authorization', `Bearer ${touristToken}`);
    expect(addVisit.status).toBe(201);

    const visits = await request(app)
      .get('/api/profile/visited')
      .set('Authorization', `Bearer ${touristToken}`);
    expect(visits.status).toBe(200);
    expect(visits.body.map((d) => d.id)).toContain('red-fort');

    const delVisit = await request(app)
      .delete('/api/destinations/red-fort/visited')
      .set('Authorization', `Bearer ${touristToken}`);
    expect(delVisit.status).toBe(200);

    const patch = await request(app)
      .patch('/api/profile')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({ name: 'Aarav S.' });
    expect(patch.status).toBe(200);
    expect(patch.body.name).toBe('Aarav S.');
  });
});

describe('Admin RBAC, CRUD & Upload validation', () => {
  it('blocks tourists from admin endpoints with 403', async () => {
    const res1 = await request(app)
      .get('/api/admin/destinations')
      .set('Authorization', `Bearer ${touristToken}`);
    expect(res1.status).toBe(403);

    const res2 = await request(app)
      .post('/api/admin/timeline')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({ destinationId: 'taj-mahal', year: 1632, title: 'Test', description: 'Desc', sourceNote: 'Src' });
    expect(res2.status).toBe(403);
  });

  it('performs admin CRUD on destination, route, and timeline', async () => {
    const createDest = await request(app)
      .post('/api/admin/destinations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        id: 'test-stepwell',
        name: 'Test Stepwell',
        city: 'Jaipur',
        state: 'Rajasthan',
        region: 'North India',
        category: 'Stepwell',
        summary: 'Test stepwell summary.',
        significance: 'Test significance.',
        lat: 26.9,
        lng: 75.8,
      });
    expect(createDest.status).toBe(201);

    const updateDest = await request(app)
      .put('/api/admin/destinations/test-stepwell')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ summary: 'Updated stepwell summary.' });
    expect(updateDest.status).toBe(200);
    expect(updateDest.body.summary).toBe('Updated stepwell summary.');

    const createTimeline = await request(app)
      .post('/api/admin/timeline')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        destinationId: 'test-stepwell',
        year: -200,
        title: 'Early foundation',
        description: 'Recorded early foundation.',
        sourceNote: 'ASI Archival Record',
      });
    expect(createTimeline.status).toBe(201);

    const timelinePublic = await request(app).get('/api/destinations/test-stepwell/timeline');
    expect(timelinePublic.status).toBe(200);
    expect(timelinePublic.body.length).toBe(1);
    expect(timelinePublic.body[0].year).toBe(-200);

    const createRoute = await request(app)
      .post('/api/admin/routes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Route',
        description: 'Test route description',
        durationHours: 3,
        difficulty: 'easy',
        stops: [{ destinationId: 'test-stepwell', note: 'Stop 1' }, { destinationId: 'hawa-mahal', note: 'Stop 2' }],
      });
    expect(createRoute.status).toBe(201);
    expect(createRoute.body.stops.length).toBe(2);

    const delRoute = await request(app)
      .delete(`/api/admin/routes/${createRoute.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRoute.status).toBe(200);

    const delTimeline = await request(app)
      .delete(`/api/admin/timeline/${createTimeline.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delTimeline.status).toBe(200);

    const delDest = await request(app)
      .delete('/api/admin/destinations/test-stepwell')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delDest.status).toBe(200);
  });

  it('validates uploads (rejects wrong type & oversize, accepts valid PNG)', async () => {
    const badType = await request(app)
      .post('/api/admin/media')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('not an image'), { filename: 'bad.txt', contentType: 'text/plain' });
    expect(badType.status).toBe(400);

    const oversize = await request(app)
      .post('/api/admin/media')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('type', 'image')
      .attach('file', Buffer.alloc(8 * 1024 * 1024 + 100), {
        filename: 'huge.png',
        contentType: 'image/png',
      });
    expect(oversize.status).toBe(400);

    const validUpload = await request(app)
      .post('/api/admin/media')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('destinationId', 'taj-mahal')
      .field('type', 'image')
      .field('title', 'Test PNG')
      .attach('file', TINY_PNG, { filename: 'tiny.png', contentType: 'image/png' });
    expect(validUpload.status).toBe(201);
    expect(validUpload.body.url).toMatch(/^\/uploads\/.+\.png$/);

    const delMedia = await request(app)
      .delete(`/api/admin/media/${validUpload.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delMedia.status).toBe(200);
  });

  it('does not expose passwordHash in /admin/users', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body.every((u) => u.passwordHash === undefined)).toBe(true);
  });

  it('supports AR content CRUD, .glb upload, gallery images, and multilingual translations', async () => {
    const glbHeader = Buffer.from('glTF\x02\x00\x00\x00', 'binary');
    const glbUpload = await request(app)
      .post('/api/admin/media')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('destinationId', 'taj-mahal')
      .field('type', 'model3d')
      .field('title', 'Taj 3D Test')
      .attach('file', glbHeader, { filename: 'taj.glb', contentType: 'model/gltf-binary' });
    expect(glbUpload.status).toBe(201);
    expect(glbUpload.body.url).toMatch(/^\/uploads\/.+\.glb$/);

    const arCreate = await request(app)
      .post('/api/admin/ar-content')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        destinationId: 'taj-mahal',
        title: 'Taj Mahal 3D Model',
        type: 'model3d',
        modelUrl: glbUpload.body.url,
        narrationText: 'Interactive 3D view.',
        status: 'published',
      });
    expect(arCreate.status).toBe(201);

    const arPublic = await request(app).get('/api/destinations/taj-mahal/ar');
    expect(arPublic.status).toBe(200);
    expect(arPublic.body.length).toBe(1);
    expect(arPublic.body[0].modelUrl).toBe(glbUpload.body.url);

    const enableHi = await request(app)
      .put('/api/admin/languages/hi')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ enabled: true });
    expect(enableHi.status).toBe(200);
    expect(enableHi.body.enabled).toBe(true);

    const trans = await request(app)
      .post('/api/admin/translations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        entityType: 'destination',
        entityId: 'taj-mahal',
        field: 'name',
        lang: 'hi',
        value: 'ताज महल',
      });
    expect(trans.status).toBe(201);

    const destHi = await request(app).get('/api/destinations/taj-mahal').query({ lang: 'hi' });
    expect(destHi.status).toBe(200);
    expect(destHi.body.name).toBe('ताज महल');

    const addImg = await request(app)
      .post('/api/admin/destinations/taj-mahal/images')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ url: 'https://example.com/taj.jpg', credit: 'Test Credit' });
    expect(addImg.status).toBe(201);

    const delImg = await request(app)
      .delete(`/api/admin/destinations/taj-mahal/images/${addImg.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delImg.status).toBe(200);

    await request(app)
      .delete(`/api/admin/translations/${trans.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    await request(app)
      .delete(`/api/admin/ar-content/${arCreate.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    await request(app)
      .delete(`/api/admin/media/${glbUpload.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
  });

  it('rejects unknown fields with 400 validation error', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Hacker', email: 'hack@example.com', password: 'Password123', role: 'admin' });
    expect(res.status).toBe(400);
  });
});

describe('Analytics events and aggregation', () => {
  it('deduplicates landmark_view within 30m per session and aggregates correctly', async () => {
    const s1 = 'session-alpha';
    const s2 = 'session-beta';

    const ev1 = await request(app).post('/api/analytics/event').send({
      type: 'landmark_view',
      destinationId: 'taj-mahal',
      sessionId: s1,
    });
    expect(ev1.status).toBe(201);
    expect(ev1.body.recorded).toBe(true);

    // Duplicate within 30 minutes should be deduped
    const ev1Dup = await request(app).post('/api/analytics/event').send({
      type: 'landmark_view',
      destinationId: 'taj-mahal',
      sessionId: s1,
    });
    expect(ev1Dup.status).toBe(200);
    expect(ev1Dup.body.deduped).toBe(true);

    // Second session viewing same landmark counts
    await request(app).post('/api/analytics/event').send({
      type: 'landmark_view',
      destinationId: 'taj-mahal',
      sessionId: s2,
    });

    await request(app).post('/api/analytics/event').send({
      type: 'route_view',
      routeId: 'sample-delhi-mughal-trail',
      sessionId: s1,
    });

    await request(app).post('/api/analytics/event').send({
      type: 'ar_open',
      destinationId: 'red-fort',
      sessionId: s1,
    });

    await request(app).post('/api/analytics/event').send({
      type: 'ar_interaction',
      destinationId: 'red-fort',
      sessionId: s1,
    });

    const summary = await request(app)
      .get('/api/admin/analytics/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(summary.status).toBe(200);
    expect(summary.body.totalVisitors).toBe(2);
    expect(summary.body.landmarkViews).toBe(2);
    expect(summary.body.arSessions).toBe(1);
    expect(summary.body.routesViewed).toBe(1);

    const visitors = await request(app)
      .get('/api/admin/analytics/visitors')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(visitors.status).toBe(200);
    expect(visitors.body.length).toBeGreaterThanOrEqual(1);
    expect(visitors.body[0].count).toBe(2);

    const top = await request(app)
      .get('/api/admin/analytics/top-landmarks')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(top.status).toBe(200);
    expect(top.body[0]).toMatchObject({ id: 'taj-mahal', views: 2 });

    const popRoutes = await request(app)
      .get('/api/admin/analytics/popular-routes')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(popRoutes.status).toBe(200);
    expect(popRoutes.body[0]).toMatchObject({ id: 'sample-delhi-mughal-trail', views: 1 });

    const ar = await request(app)
      .get('/api/admin/analytics/ar')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ar.status).toBe(200);
    expect(ar.body.opens).toBe(1);
    expect(ar.body.interactions).toBe(1);
    expect(ar.body.byLandmark[0]).toMatchObject({ id: 'red-fort', opens: 1, interactions: 1 });
  });
});
