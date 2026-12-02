import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DEFAULT_SECRETS = new Set([
  'replace-with-a-long-random-secret',
  'secret',
  'changeme',
  'change-me',
]);

const DEFAULT_ADMIN_PASSWORDS = new Set([
  'change-me-admin-password',
  'admin123',
  'password',
  'changeme',
]);

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 8000),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-in-env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@heritageroute.local').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'change-me-admin-password',
  storageDriver: process.env.STORAGE_DRIVER || 'local',
  uploadDir: path.resolve(__dirname, '..', process.env.UPLOAD_DIR || 'uploads'),
};

export function assertProductionConfig() {
  if (config.nodeEnv !== 'production') return;
  if (!process.env.JWT_SECRET || DEFAULT_SECRETS.has(process.env.JWT_SECRET) || process.env.JWT_SECRET.length < 16) {
    throw new Error('Refusing to start in production with a default or weak JWT_SECRET.');
  }
  if (!process.env.ADMIN_EMAIL || config.adminEmail === 'admin@heritageroute.local') {
    throw new Error('Refusing to start in production with default ADMIN_EMAIL.');
  }
  if (!process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORDS.has(config.adminPassword)) {
    throw new Error('Refusing to start in production with default ADMIN_PASSWORD.');
  }
}
