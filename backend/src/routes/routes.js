import { Router } from 'express';
import { prisma } from '../prisma.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { serializeRoute } from '../utils/destinationSerializer.js';
import { getTranslationsMap } from '../services/translations.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const lang = String(req.query.lang || 'en');
    const routes = await prisma.route.findMany({
      where: { published: true },
      include: {
        stops: {
          orderBy: { sortOrder: 'asc' },
          include: {
            destination: {
              include: { gallery: { orderBy: { sortOrder: 'asc' } } },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const routeIds = routes.map((r) => r.id);
    const destIds = [...new Set(routes.flatMap((r) => r.stops.map((s) => s.destinationId)))];
    const [routeTrans, destTrans] = await Promise.all([
      getTranslationsMap('route', routeIds, lang),
      getTranslationsMap('destination', destIds, lang),
    ]);

    res.json(
      routes.map((route) =>
        serializeRoute(route, {
          routeTranslation: routeTrans.get(route.id),
          destTranslations: destTrans,
        })
      )
    );
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const lang = String(req.query.lang || 'en');

    const route = await prisma.route.findFirst({
      where: { id, published: true },
      include: {
        stops: {
          orderBy: { sortOrder: 'asc' },
          include: {
            destination: {
              include: { gallery: { orderBy: { sortOrder: 'asc' } } },
            },
          },
        },
      },
    });

    if (!route) {
      throw new AppError(404, 'Heritage route not found.');
    }

    const destIds = route.stops.map((s) => s.destinationId);
    const [routeTrans, destTrans] = await Promise.all([
      getTranslationsMap('route', [route.id], lang),
      getTranslationsMap('destination', destIds, lang),
    ]);

    res.json(
      serializeRoute(route, {
        routeTranslation: routeTrans.get(route.id),
        destTranslations: destTrans,
      })
    );
  })
);

export default router;
