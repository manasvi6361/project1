import { Router } from 'express';
import { prisma } from '../prisma.js';
import { asyncHandler } from '../utils/errors.js';

const router = Router();

router.get(
  '/languages',
  asyncHandler(async (_req, res) => {
    const languages = await prisma.language.findMany({
      where: { enabled: true },
      orderBy: { code: 'asc' },
    });
    res.json(languages);
  })
);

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
      orderBy: [{ entityType: 'asc' }, { field: 'asc' }],
    });
    res.json(rows);
  })
);

export default router;
