import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { AppError, asyncHandler, validate } from '../utils/errors.js';

const router = Router();

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name.').max(120),
    email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
    password: z.string().min(8, 'Use at least 8 characters.').max(128),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
    password: z.string().min(1, 'Enter your password.'),
  })
  .strict();

router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', {
        email: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'tourist',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        preferredLang: true,
      },
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        preferredLang: user.preferredLang,
      },
    });
  })
);

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new AppError(401, 'Incorrect email or password.');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Incorrect email or password.');
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        preferredLang: user.preferredLang,
      },
    });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      preferredLang: req.user.preferredLang,
    });
  })
);

export default router;
