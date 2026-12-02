import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { AppError, asyncHandler, validate } from '../utils/errors.js';
import { serializeDestination, serializeRoute } from '../utils/destinationSerializer.js';
import { MAX_ANY_UPLOAD_BYTES, storageService, validateUploadedFile } from '../services/storage.js';

const router = Router();
router.use(authenticate, requireAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ANY_UPLOAD_BYTES },
});

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || v.startsWith('/uploads/') || /^https?:\/\//i.test(v),
    'URL must start with https://, http://, or /uploads/.'
  );

// --- Destinations ---
const destinationCreateSchema = z
  .object({
    id: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9-]+$/, 'Slug ID may only contain lowercase letters, numbers, and hyphens.'),
    name: z.string().trim().min(2).max(160),
    city: z.string().trim().min(1).max(120),
    state: z.string().trim().min(1).max(120),
    region: z.string().trim().min(2).max(100),
    category: z.string().trim().min(2).max(80),
    summary: z.string().trim().min(2).max(2000),
    significance: z.string().trim().min(2).max(2000),
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    image: safeUrlSchema.optional().default(''),
    attribution: z.string().trim().max(500).optional().default(''),
    published: z.boolean().optional().default(true),
  })
  .strict();

const destinationUpdateSchema = destinationCreateSchema.omit({ id: true }).partial().strict();

const galleryImageSchema = z
  .object({
    url: safeUrlSchema.refine((v) => v.length > 0, 'Image URL is required.'),
    credit: z.string().trim().max(500).optional().default(''),
    pageUrl: safeUrlSchema.optional().default(''),
    sortOrder: z.coerce.number().int().min(0).optional().default(0),
  })
  .strict();

router.get(
  '/destinations',
  asyncHandler(async (_req, res) => {
    const rows = await prisma.destination.findMany({
      include: { gallery: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { createdAt: 'asc' },
    });
    res.json(rows.map((d) => serializeDestination(d, { includePublished: true })));
  })
);

router.post(
  '/destinations',
  validate(destinationCreateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.destination.findUnique({ where: { id: req.body.id } });
    if (existing) {
      throw new AppError(409, 'A destination with this slug ID already exists.', {
        id: 'A destination with this slug ID already exists.',
      });
    }
    const created = await prisma.destination.create({
      data: req.body,
      include: { gallery: true },
    });
    res.status(201).json(serializeDestination(created, { includePublished: true }));
  })
);

router.put(
  '/destinations/:id',
  validate(destinationUpdateSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.destination.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Destination not found.');

    const updated = await prisma.destination.update({
      where: { id },
      data: req.body,
      include: { gallery: { orderBy: { sortOrder: 'asc' } } },
    });
    res.json(serializeDestination(updated, { includePublished: true }));
  })
);

router.delete(
  '/destinations/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.destination.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Destination not found.');
    await prisma.destination.delete({ where: { id } });
    res.json({ ok: true, id });
  })
);

router.post(
  '/destinations/:id/images',
  validate(galleryImageSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const dest = await prisma.destination.findUnique({ where: { id } });
    if (!dest) throw new AppError(404, 'Destination not found.');

    const img = await prisma.destinationImage.create({
      data: {
        destinationId: id,
        url: req.body.url,
        credit: req.body.credit,
        pageUrl: req.body.pageUrl,
        sortOrder: req.body.sortOrder,
      },
    });
    res.status(201).json({
      id: img.id,
      destinationId: img.destinationId,
      url: img.url,
      credit: img.credit,
      page: img.pageUrl,
      sortOrder: img.sortOrder,
    });
  })
);

router.delete(
  '/destinations/:id/images/:imageId',
  asyncHandler(async (req, res) => {
    const { id, imageId } = req.params;
    const existing = await prisma.destinationImage.findFirst({
      where: { id: imageId, destinationId: id },
    });
    if (!existing) throw new AppError(404, 'Gallery image not found.');
    await prisma.destinationImage.delete({ where: { id: imageId } });
    res.json({ ok: true, id: imageId });
  })
);

// --- Routes ---
const routeStopInputSchema = z
  .object({
    destinationId: z.string().trim().min(1),
    note: z.string().trim().max(500).optional().default(''),
    sortOrder: z.coerce.number().int().min(0).optional(),
  })
  .strict();

const routeCreateSchema = z
  .object({
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().min(2).max(2000),
    durationHours: z.coerce.number().positive().max(1000),
    difficulty: z.enum(['easy', 'moderate', 'challenging']),
    coverImage: safeUrlSchema.optional().default(''),
    published: z.boolean().optional().default(true),
    stops: z.array(routeStopInputSchema).min(1, 'A route must contain at least one stop.'),
  })
  .strict();

const routeUpdateSchema = routeCreateSchema.partial().strict();

async function ensureStopsExist(stops) {
  const ids = [...new Set(stops.map((s) => s.destinationId))];
  const found = await prisma.destination.findMany({
    where: { id: { in: ids } },
    select: { id: true },
  });
  const foundSet = new Set(found.map((d) => d.id));
  const missing = ids.filter((id) => !foundSet.has(id));
  if (missing.length) {
    throw new AppError(400, `Unknown destination IDs in stops: ${missing.join(', ')}`, {
      stops: `Unknown destination IDs: ${missing.join(', ')}`,
    });
  }
}

router.get(
  '/routes',
  asyncHandler(async (_req, res) => {
    const routes = await prisma.route.findMany({
      include: {
        stops: {
          orderBy: { sortOrder: 'asc' },
          include: { destination: { include: { gallery: { orderBy: { sortOrder: 'asc' } } } } },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json(routes.map((r) => serializeRoute(r, { includePublished: true })));
  })
);

router.post(
  '/routes',
  validate(routeCreateSchema),
  asyncHandler(async (req, res) => {
    const { stops, ...routeData } = req.body;
    await ensureStopsExist(stops);

    const created = await prisma.route.create({
      data: {
        ...routeData,
        stops: {
          create: stops.map((s, idx) => ({
            destinationId: s.destinationId,
            note: s.note || '',
            sortOrder: s.sortOrder ?? idx,
          })),
        },
      },
      include: {
        stops: {
          orderBy: { sortOrder: 'asc' },
          include: { destination: { include: { gallery: { orderBy: { sortOrder: 'asc' } } } } },
        },
      },
    });
    res.status(201).json(serializeRoute(created, { includePublished: true }));
  })
);

router.put(
  '/routes/:id',
  validate(routeUpdateSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.route.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Route not found.');

    const { stops, ...routeData } = req.body;
    if (stops) {
      await ensureStopsExist(stops);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (stops) {
        await tx.routeStop.deleteMany({ where: { routeId: id } });
      }
      return tx.route.update({
        where: { id },
        data: {
          ...routeData,
          ...(stops
            ? {
                stops: {
                  create: stops.map((s, idx) => ({
                    destinationId: s.destinationId,
                    note: s.note || '',
                    sortOrder: s.sortOrder ?? idx,
                  })),
                },
              }
            : {}),
        },
        include: {
          stops: {
            orderBy: { sortOrder: 'asc' },
            include: { destination: { include: { gallery: { orderBy: { sortOrder: 'asc' } } } } },
          },
        },
      });
    });

    res.json(serializeRoute(updated, { includePublished: true }));
  })
);

router.delete(
  '/routes/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.route.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Route not found.');
    await prisma.route.delete({ where: { id } });
    res.json({ ok: true, id });
  })
);

// --- Timeline ---
const timelineCreateSchema = z
  .object({
    destinationId: z.string().trim().min(1),
    year: z.coerce.number().int().min(-10000).max(2100),
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().min(2).max(4000),
    sourceNote: z.string().trim().min(2, 'Source citation note is required.').max(1000),
    sortOrder: z.coerce.number().int().min(0).optional().default(0),
  })
  .strict();

const timelineUpdateSchema = timelineCreateSchema.partial().strict();

router.get(
  '/timeline',
  asyncHandler(async (req, res) => {
    const { destinationId } = req.query;
    const where = destinationId ? { destinationId: String(destinationId) } : {};
    const rows = await prisma.timelineEvent.findMany({
      where,
      orderBy: [{ destinationId: 'asc' }, { sortOrder: 'asc' }, { year: 'asc' }],
    });
    res.json(rows);
  })
);

router.post(
  '/timeline',
  validate(timelineCreateSchema),
  asyncHandler(async (req, res) => {
    const dest = await prisma.destination.findUnique({
      where: { id: req.body.destinationId },
      select: { id: true },
    });
    if (!dest) {
      throw new AppError(404, 'Destination not found.', { destinationId: 'Destination not found.' });
    }
    const created = await prisma.timelineEvent.create({ data: req.body });
    res.status(201).json(created);
  })
);

router.put(
  '/timeline/:id',
  validate(timelineUpdateSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.timelineEvent.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Timeline event not found.');
    if (req.body.destinationId) {
      const dest = await prisma.destination.findUnique({ where: { id: req.body.destinationId } });
      if (!dest) throw new AppError(404, 'Destination not found.');
    }
    const updated = await prisma.timelineEvent.update({ where: { id }, data: req.body });
    res.json(updated);
  })
);

router.delete(
  '/timeline/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.timelineEvent.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Timeline event not found.');
    await prisma.timelineEvent.delete({ where: { id } });
    res.json({ ok: true, id });
  })
);

// --- AR Content ---
const arCreateSchema = z
  .object({
    destinationId: z.string().trim().min(1),
    title: z.string().trim().min(2).max(200),
    type: z.enum(['model3d', 'overlay', 'story']),
    modelUrl: safeUrlSchema.optional().default(''),
    thumbnailUrl: safeUrlSchema.optional().default(''),
    narrationText: z.string().trim().max(5000).optional().default(''),
    status: z.enum(['draft', 'published']).optional().default('draft'),
  })
  .strict();

const arUpdateSchema = arCreateSchema.partial().strict();

router.get(
  '/ar-content',
  asyncHandler(async (req, res) => {
    const { destinationId } = req.query;
    const where = destinationId ? { destinationId: String(destinationId) } : {};
    const rows = await prisma.aRContent.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    res.json(rows);
  })
);

router.post(
  '/ar-content',
  validate(arCreateSchema),
  asyncHandler(async (req, res) => {
    const dest = await prisma.destination.findUnique({
      where: { id: req.body.destinationId },
      select: { id: true },
    });
    if (!dest) {
      throw new AppError(404, 'Destination not found.', { destinationId: 'Destination not found.' });
    }
    const created = await prisma.aRContent.create({ data: req.body });
    res.status(201).json(created);
  })
);

router.put(
  '/ar-content/:id',
  validate(arUpdateSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.aRContent.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'AR content item not found.');
    const updated = await prisma.aRContent.update({ where: { id }, data: req.body });
    res.json(updated);
  })
);

router.delete(
  '/ar-content/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.aRContent.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'AR content item not found.');
    await prisma.aRContent.delete({ where: { id } });
    res.json({ ok: true, id });
  })
);

// --- Media uploads ---
const mediaBodySchema = z
  .object({
    destinationId: z.string().trim().optional().nullable(),
    type: z.enum(['image', 'video', 'audio', 'model3d']).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    language: z.string().trim().max(15).optional().default(''),
    credit: z.string().trim().max(400).optional().default(''),
    licence: z.string().trim().max(200).optional().default(''),
  })
  .strict();

const mediaUpdateSchema = z
  .object({
    destinationId: z.string().trim().nullable().optional(),
    title: z.string().trim().min(1).max(200).optional(),
    language: z.string().trim().max(15).optional(),
    credit: z.string().trim().max(400).optional(),
    licence: z.string().trim().max(200).optional(),
  })
  .strict();

router.get(
  '/media',
  asyncHandler(async (req, res) => {
    const { destinationId, type } = req.query;
    const where = {};
    if (destinationId) where.destinationId = String(destinationId);
    if (type) where.type = String(type);
    const rows = await prisma.media.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    res.json(rows);
  })
);

router.post(
  '/media',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const parsed = mediaBodySchema.parse(req.body || {});
    const check = validateUploadedFile(req.file, parsed.type);
    if (!check.valid) {
      throw new AppError(400, check.message, { file: check.message });
    }

    let destinationId = parsed.destinationId || null;
    if (destinationId) {
      const dest = await prisma.destination.findUnique({ where: { id: destinationId }, select: { id: true } });
      if (!dest) {
        throw new AppError(404, 'Destination not found.', { destinationId: 'Destination not found.' });
      }
    }

    const stored = await storageService.save(req.file);
    const media = await prisma.media.create({
      data: {
        destinationId,
        type: check.type,
        url: stored.url,
        title: parsed.title || req.file.originalname,
        language: parsed.language || '',
        credit: parsed.credit || '',
        licence: parsed.licence || '',
        sizeBytes: stored.sizeBytes,
        mimeType: stored.mimeType,
        uploadedBy: req.user.id,
      },
    });
    res.status(201).json(media);
  })
);

router.put(
  '/media/:id',
  validate(mediaUpdateSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.media.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Media item not found.');
    const updated = await prisma.media.update({ where: { id }, data: req.body });
    res.json(updated);
  })
);

router.delete(
  '/media/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.media.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Media item not found.');
    await prisma.media.delete({ where: { id } });
    await storageService.remove(existing.url);
    res.json({ ok: true, id });
  })
);

// --- Languages & Translations ---
const languageCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2)
      .max(10)
      .regex(/^[a-z-]+$/i, 'Invalid language code.'),
    name: z.string().trim().min(2).max(80),
    enabled: z.boolean().optional().default(false),
  })
  .strict();

const languageUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    enabled: z.boolean().optional(),
  })
  .strict();

router.get(
  '/languages',
  asyncHandler(async (_req, res) => {
    const rows = await prisma.language.findMany({ orderBy: { code: 'asc' } });
    res.json(rows);
  })
);

router.post(
  '/languages',
  validate(languageCreateSchema),
  asyncHandler(async (req, res) => {
    const code = req.body.code.toLowerCase();
    const existing = await prisma.language.findUnique({ where: { code } });
    if (existing) throw new AppError(409, 'Language code already exists.');
    const created = await prisma.language.create({
      data: { code, name: req.body.name, enabled: req.body.enabled },
    });
    res.status(201).json(created);
  })
);

router.put(
  '/languages/:code',
  validate(languageUpdateSchema),
  asyncHandler(async (req, res) => {
    const code = req.params.code.toLowerCase();
    const existing = await prisma.language.findUnique({ where: { code } });
    if (!existing) throw new AppError(404, 'Language not found.');
    const updated = await prisma.language.update({ where: { code }, data: req.body });
    res.json(updated);
  })
);

router.delete(
  '/languages/:code',
  asyncHandler(async (req, res) => {
    const code = req.params.code.toLowerCase();
    if (code === 'en') throw new AppError(400, 'English (en) cannot be deleted.');
    const existing = await prisma.language.findUnique({ where: { code } });
    if (!existing) throw new AppError(404, 'Language not found.');
    await prisma.language.delete({ where: { code } });
    res.json({ ok: true, code });
  })
);

const translationCreateSchema = z
  .object({
    entityType: z.string().trim().min(2).max(40),
    entityId: z.string().trim().min(1).max(120),
    field: z.string().trim().min(1).max(60),
    lang: z.string().trim().min(2).max(10),
    value: z.string().trim().min(1).max(5000),
  })
  .strict();

const translationUpdateSchema = z
  .object({
    value: z.string().trim().min(1).max(5000),
  })
  .strict();

router.get(
  '/translations',
  asyncHandler(async (req, res) => {
    const { entityType, entityId, lang } = req.query;
    const where = {};
    if (entityType) where.entityType = String(entityType);
    if (entityId) where.entityId = String(entityId);
    if (lang) where.lang = String(lang);
    const rows = await prisma.translation.findMany({
      where,
      orderBy: [{ entityType: 'asc' }, { entityId: 'asc' }, { lang: 'asc' }],
    });
    res.json(rows);
  })
);

router.post(
  '/translations',
  validate(translationCreateSchema),
  asyncHandler(async (req, res) => {
    const { entityType, entityId, field, lang, value } = req.body;
    const saved = await prisma.translation.upsert({
      where: {
        entityType_entityId_field_lang: {
          entityType,
          entityId,
          field,
          lang: lang.toLowerCase(),
        },
      },
      update: { value },
      create: { entityType, entityId, field, lang: lang.toLowerCase(), value },
    });
    res.status(201).json(saved);
  })
);

router.put(
  '/translations/:id',
  validate(translationUpdateSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.translation.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Translation not found.');
    const updated = await prisma.translation.update({
      where: { id },
      data: { value: req.body.value },
    });
    res.json(updated);
  })
);

router.delete(
  '/translations/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.translation.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Translation not found.');
    await prisma.translation.delete({ where: { id } });
    res.json({ ok: true, id });
  })
);

// --- Users (read-only) ---
router.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        preferredLang: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  })
);

// --- Analytics ---
function parseDateRange(query) {
  const createdAt = {};
  if (query.from) {
    const d = new Date(String(query.from));
    if (Number.isNaN(d.getTime())) throw new AppError(400, 'Invalid "from" date.');
    createdAt.gte = d;
  }
  if (query.to) {
    const d = new Date(String(query.to));
    if (Number.isNaN(d.getTime())) throw new AppError(400, 'Invalid "to" date.');
    createdAt.lte = d;
  }
  return Object.keys(createdAt).length ? createdAt : undefined;
}

router.get(
  '/analytics/summary',
  asyncHandler(async (req, res) => {
    const createdAt = parseDateRange(req.query);
    const eventWhere = createdAt ? { createdAt } : {};

    const [distinctSessions, totalUsers, landmarkViews, arSessions, routesViewed] = await Promise.all([
      prisma.analyticsEvent.findMany({
        where: eventWhere,
        distinct: ['sessionId'],
        select: { sessionId: true },
      }),
      prisma.user.count(),
      prisma.analyticsEvent.count({ where: { ...eventWhere, type: 'landmark_view' } }),
      prisma.analyticsEvent.count({ where: { ...eventWhere, type: 'ar_open' } }),
      prisma.analyticsEvent.count({ where: { ...eventWhere, type: 'route_view' } }),
    ]);

    res.json({
      totalVisitors: distinctSessions.length,
      totalUsers,
      landmarkViews,
      arSessions,
      routesViewed,
    });
  })
);

router.get(
  '/analytics/visitors',
  asyncHandler(async (req, res) => {
    const createdAt = parseDateRange(req.query);
    const fromDate = createdAt?.gte || new Date('1970-01-01T00:00:00.000Z');
    const toDate = createdAt?.lte || new Date('2999-12-31T23:59:59.999Z');

    const rows = await prisma.$queryRaw`
      SELECT TO_CHAR(DATE_TRUNC('day', "createdAt"), 'YYYY-MM-DD') AS date,
             COUNT(DISTINCT "sessionId")::int AS count
      FROM "AnalyticsEvent"
      WHERE "createdAt" >= ${fromDate} AND "createdAt" <= ${toDate}
      GROUP BY DATE_TRUNC('day', "createdAt")
      ORDER BY DATE_TRUNC('day', "createdAt") ASC
    `;

    res.json(rows);
  })
);

router.get(
  '/analytics/top-landmarks',
  asyncHandler(async (req, res) => {
    const createdAt = parseDateRange(req.query);
    const grouped = await prisma.analyticsEvent.groupBy({
      by: ['destinationId'],
      where: {
        type: 'landmark_view',
        destinationId: { not: null },
        ...(createdAt ? { createdAt } : {}),
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    const ids = grouped.map((g) => g.destinationId).filter(Boolean);
    const dests = ids.length
      ? await prisma.destination.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
      : [];
    const nameMap = new Map(dests.map((d) => [d.id, d.name]));

    res.json(
      grouped.map((g) => ({
        id: g.destinationId,
        name: nameMap.get(g.destinationId) || g.destinationId,
        views: g._count.id,
      }))
    );
  })
);

router.get(
  '/analytics/popular-routes',
  asyncHandler(async (req, res) => {
    const createdAt = parseDateRange(req.query);
    const grouped = await prisma.analyticsEvent.groupBy({
      by: ['routeId'],
      where: {
        type: 'route_view',
        routeId: { not: null },
        ...(createdAt ? { createdAt } : {}),
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    const ids = grouped.map((g) => g.routeId).filter(Boolean);
    const routes = ids.length
      ? await prisma.route.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } })
      : [];
    const titleMap = new Map(routes.map((r) => [r.id, r.title]));

    res.json(
      grouped.map((g) => ({
        id: g.routeId,
        title: titleMap.get(g.routeId) || g.routeId,
        views: g._count.id,
      }))
    );
  })
);

router.get(
  '/analytics/ar',
  asyncHandler(async (req, res) => {
    const createdAt = parseDateRange(req.query);
    const whereBase = {
      type: { in: ['ar_open', 'ar_interaction'] },
      ...(createdAt ? { createdAt } : {}),
    };

    const [opens, interactions, grouped] = await Promise.all([
      prisma.analyticsEvent.count({ where: { type: 'ar_open', ...(createdAt ? { createdAt } : {}) } }),
      prisma.analyticsEvent.count({ where: { type: 'ar_interaction', ...(createdAt ? { createdAt } : {}) } }),
      prisma.analyticsEvent.groupBy({
        by: ['destinationId', 'type'],
        where: { ...whereBase, destinationId: { not: null } },
        _count: { id: true },
      }),
    ]);

    const byMap = new Map();
    for (const row of grouped) {
      if (!row.destinationId) continue;
      if (!byMap.has(row.destinationId)) {
        byMap.set(row.destinationId, { id: row.destinationId, opens: 0, interactions: 0 });
      }
      const entry = byMap.get(row.destinationId);
      if (row.type === 'ar_open') entry.opens += row._count.id;
      if (row.type === 'ar_interaction') entry.interactions += row._count.id;
    }

    const ids = [...byMap.keys()];
    const dests = ids.length
      ? await prisma.destination.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
      : [];
    const nameMap = new Map(dests.map((d) => [d.id, d.name]));

    const byLandmark = [...byMap.values()]
      .map((item) => ({
        id: item.id,
        name: nameMap.get(item.id) || item.id,
        opens: item.opens,
        interactions: item.interactions,
      }))
      .sort((a, b) => b.opens + b.interactions - (a.opens + a.interactions));

    res.json({ opens, interactions, byLandmark });
  })
);

export default router;
