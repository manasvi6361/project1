import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authenticate } from '../middleware/auth.js';
import { AppError, asyncHandler, validate } from '../utils/errors.js';
import { serializeDestination } from '../utils/destinationSerializer.js';

const router = Router();
router.use(authenticate);

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120).optional(),
    preferredLang: z.string().trim().min(2).max(10).optional(),
  })
  .strict();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json({
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      preferredLang: req.user.preferredLang,
      createdAt: req.user.createdAt,
    });
  })
);

router.patch(
  '/',
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const data = {};
    if (req.body.name !== undefined) data.name = req.body.name;
    if (req.body.preferredLang !== undefined) {
      const lang = await prisma.language.findUnique({ where: { code: req.body.preferredLang } });
      if (!lang) {
        throw new AppError(400, 'Unsupported language code.', {
          preferredLang: 'Unsupported language code.',
        });
      }
      data.preferredLang = req.body.preferredLang;
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        preferredLang: true,
        createdAt: true,
      },
    });
    res.json(updated);
  })
);

router.get(
  '/favourites',
  asyncHandler(async (req, res) => {
    const rows = await prisma.favourite.findMany({
      where: { userId: req.user.id },
      include: {
        destination: {
          include: { gallery: { orderBy: { sortOrder: 'asc' } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(
      rows.map((r) => ({
        ...serializeDestination(r.destination),
        favouritedAt: r.createdAt,
      }))
    );
  })
);

router.get(
  '/visited',
  asyncHandler(async (req, res) => {
    const rows = await prisma.visit.findMany({
      where: { userId: req.user.id },
      include: {
        destination: {
          include: { gallery: { orderBy: { sortOrder: 'asc' } } },
        },
      },
      orderBy: { visitedAt: 'desc' },
    });
    res.json(
      rows.map((r) => ({
        ...serializeDestination(r.destination),
        visitedAt: r.visitedAt,
      }))
    );
  })
);

export default router;
