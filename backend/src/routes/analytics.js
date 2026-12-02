import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { optionalAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../utils/errors.js';

const router = Router();

const eventSchema = z
  .object({
    type: z.enum([
      'page_view',
      'landmark_view',
      'route_view',
      'ar_open',
      'ar_interaction',
      'audio_play',
      'video_play',
    ]),
    destinationId: z.string().trim().min(1).max(120).optional().nullable(),
    routeId: z.string().trim().min(1).max(120).optional().nullable(),
    sessionId: z.string().trim().min(1, 'sessionId is required.').max(128),
  })
  .strict();

router.post(
  '/event',
  optionalAuth,
  validate(eventSchema),
  asyncHandler(async (req, res) => {
    const { type, destinationId, routeId, sessionId } = req.body;

    if (type === 'landmark_view' && destinationId) {
      const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
      const recent = await prisma.analyticsEvent.findFirst({
        where: {
          type: 'landmark_view',
          sessionId,
          destinationId,
          createdAt: { gte: thirtyMinsAgo },
        },
      });
      if (recent) {
        return res.status(200).json({ recorded: false, deduped: true, event: recent });
      }
    }

    let validDestId = null;
    if (destinationId) {
      const exists = await prisma.destination.findUnique({ where: { id: destinationId }, select: { id: true } });
      if (exists) validDestId = exists.id;
    }

    let validRouteId = null;
    if (routeId) {
      const exists = await prisma.route.findUnique({ where: { id: routeId }, select: { id: true } });
      if (exists) validRouteId = exists.id;
    }

    const event = await prisma.analyticsEvent.create({
      data: {
        type,
        destinationId: validDestId,
        routeId: validRouteId,
        userId: req.user?.id || null,
        sessionId,
      },
    });

    res.status(201).json({ recorded: true, deduped: false, event });
  })
);

export default router;
