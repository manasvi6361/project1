import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from '../prisma.js';
import { AppError } from '../utils/errors.js';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

async function resolveUserFromHeader(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const payload = jwt.verify(token, config.jwtSecret);
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      preferredLang: true,
      createdAt: true,
    },
  });
  return user || null;
}

export async function authenticate(req, _res, next) {
  try {
    const user = await resolveUserFromHeader(req);
    if (!user) {
      return next(new AppError(401, 'Authentication required. Please sign in.'));
    }
    req.user = user;
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired authentication token.'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    req.user = await resolveUserFromHeader(req);
  } catch {
    req.user = null;
  }
  next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError(401, 'Authentication required. Please sign in.'));
  }
  if (req.user.role !== 'admin') {
    return next(new AppError(403, 'Administrator privileges are required for this action.'));
  }
  next();
}
