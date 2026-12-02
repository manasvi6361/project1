import { Router } from 'express';
import { prisma } from '../prisma.js';
import { authenticate } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { serializeDestination } from '../utils/destinationSerializer.js';
import { applyTranslation, getTranslationsMap } from '../services/translations.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { region, category, q, page, limit, lang = 'en' } = req.query;

    const where = { published: true };
    if (region && region !== 'All') {
      where.region = String(region);
    }
    if (category && category !== 'All') {
      where.category = String(category);
    }
    if (q && String(q).trim()) {
      const search = String(q).trim();
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { state: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (page !== undefined) {
      const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 12));
      const [total, rows] = await Promise.all([
        prisma.destination.count({ where }),
        prisma.destination.findMany({
          where,
          include: { gallery: { orderBy: { sortOrder: 'asc' } } },
          orderBy: { createdAt: 'asc' },
          skip: (pageNum - 1) * limitNum,
          take: limitNum,
        }),
      ]);
      const transMap = await getTranslationsMap('destination', rows.map((d) => d.id), String(lang));
      return res.json({
        items: rows.map((d) => serializeDestination(d, { translation: transMap.get(d.id) })),
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      });
    }

    const rows = await prisma.destination.findMany({
      where,
      include: { gallery: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { createdAt: 'asc' },
    });
    const transMap = await getTranslationsMap('destination', rows.map((d) => d.id), String(lang));
    res.json(rows.map((d) => serializeDestination(d, { translation: transMap.get(d.id) })));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const lang = String(req.query.lang || 'en');

    const dest = await prisma.destination.findFirst({
      where: { id, published: true },
      include: {
        gallery: { orderBy: { sortOrder: 'asc' } },
        media: { orderBy: { createdAt: 'desc' } },
        _count: {
          select: { timelineEvents: true },
        },
        arContents: {
          where: { status: 'published' },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!dest) {
      throw new AppError(404, 'Destination not found.');
    }

    const transMap = await getTranslationsMap('destination', [dest.id], lang);
    const serialized = serializeDestination(dest, { translation: transMap.get(dest.id) });

    res.json({
      ...serialized,
      timelineCount: dest._count.timelineEvents,
      arAvailable: dest.arContents.length > 0,
      arCount: dest.arContents.length,
      media: dest.media,
    });
  })
);

router.get(
  '/:id/timeline',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const lang = String(req.query.lang || 'en');

    const dest = await prisma.destination.findFirst({ where: { id, published: true }, select: { id: true } });
    if (!dest) throw new AppError(404, 'Destination not found.');

    const events = await prisma.timelineEvent.findMany({
      where: { destinationId: id },
      orderBy: [{ sortOrder: 'asc' }, { year: 'asc' }],
    });

    const transMap = await getTranslationsMap('timeline', events.map((e) => e.id), lang);
    res.json(events.map((e) => applyTranslation(e, transMap.get(e.id))));
  })
);

router.get(
  '/:id/ar',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const lang = String(req.query.lang || 'en');

    const dest = await prisma.destination.findFirst({ where: { id, published: true }, select: { id: true } });
    if (!dest) throw new AppError(404, 'Destination not found.');

    const items = await prisma.aRContent.findMany({
      where: { destinationId: id, status: 'published' },
      orderBy: { createdAt: 'asc' },
    });

    const transMap = await getTranslationsMap('ar', items.map((a) => a.id), lang);
    res.json(items.map((a) => applyTranslation(a, transMap.get(a.id))));
  })
);

router.get(
  '/:id/media',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { type, lang } = req.query;

    const dest = await prisma.destination.findFirst({ where: { id, published: true }, select: { id: true } });
    if (!dest) throw new AppError(404, 'Destination not found.');

    const where = { destinationId: id };
    if (type) where.type = String(type);
    if (lang) where.language = String(lang);

    const media = await prisma.media.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    res.json(media);
  })
);

router.post(
  '/:id/favourite',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const dest = await prisma.destination.findUnique({ where: { id }, select: { id: true } });
    if (!dest) throw new AppError(404, 'Destination not found.');

    const fav = await prisma.favourite.upsert({
      where: { userId_destinationId: { userId: req.user.id, destinationId: id } },
      update: {},
      create: { userId: req.user.id, destinationId: id },
    });
    res.status(201).json(fav);
  })
);

router.delete(
  '/:id/favourite',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    await prisma.favourite.deleteMany({
      where: { userId: req.user.id, destinationId: id },
    });
    res.json({ ok: true, destinationId: id });
  })
);

router.post(
  '/:id/visited',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const dest = await prisma.destination.findUnique({ where: { id }, select: { id: true } });
    if (!dest) throw new AppError(404, 'Destination not found.');

    const visit = await prisma.visit.upsert({
      where: { userId_destinationId: { userId: req.user.id, destinationId: id } },
      update: { visitedAt: new Date() },
      create: { userId: req.user.id, destinationId: id },
    });
    res.status(201).json(visit);
  })
);

router.delete(
  '/:id/visited',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    await prisma.visit.deleteMany({
      where: { userId: req.user.id, destinationId: id },
    });
    res.json({ ok: true, destinationId: id });
  })
);

export default router;
