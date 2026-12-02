import os from 'node:os';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { config } from './config.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, AppError } from './utils/errors.js';
import { openApiSpec } from './docs/openapi.js';

import authRoutes from './routes/auth.js';
import destinationRoutes from './routes/destinations.js';
import routeRoutes from './routes/routes.js';
import languageRoutes from './routes/languages.js';
import profileRoutes from './routes/profile.js';
import analyticsRoutes from './routes/analytics.js';
import adminRoutes from './routes/admin.js';

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = config.clientOrigin
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        const normalized = origin ? origin.replace(/\/+$/, '') : '';
        if (!normalized || allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        if (
          config.nodeEnv !== 'production' &&
          /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i.test(
            origin
          )
        ) {
          return callback(null, true);
        }
        return callback(new AppError(403, 'Origin not allowed by CORS.'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use('/uploads', express.static(config.uploadDir));

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString(), lanIp: getLanIp() });
  });

  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/auth', authRoutes);
  app.use('/api/destinations', destinationRoutes);
  app.use('/api/routes', routeRoutes);
  app.use('/api', languageRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api/*', (_req, _res, next) => {
    next(new AppError(404, 'API endpoint not found.'));
  });

  app.use(errorHandler);
  return app;
}
