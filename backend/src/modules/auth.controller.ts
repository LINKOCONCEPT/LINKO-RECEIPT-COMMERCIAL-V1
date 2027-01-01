import { Request, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import {
  hashPassword,
  generateAccessToken,
  createSession,
} from './auth.service.js';

const registerSchema = z.object({
  businessName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().min(10),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  deviceType: z.enum(['PHONE', 'LAPTOP']).optional(),
});

function zodError(err: z.ZodError) {
  return err.issues.map((i) => ({
    path: i.path,
    message: i.message,
  }));
}

// ---------- REGISTER ----------
export const register = async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: zodError(parsed.error) });
    }

    const { businessName, email, password, phone } = parsed.data;
    const emailLower = email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await hashPassword(password);
    const trialEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const { user } = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: {
          name: businessName,
          phone,
          email: emailLower,
          subscriptionStatus: 'ACTIVE',
          subscriptionEndDate: trialEnd,
          trialEndsAt: trialEnd,
        },
      });

      const user = await tx.user.create({
        data: {
          email: emailLower,
          name: businessName,
          passwordHash,
          role: 'OWNER',
          isActive: true,
          businessId: business.id,
        },
      });

      return { business, user };
    });

    const accessToken = generateAccessToken(user.id, user.role, user.businessId);
    await createSession(user.id, 'LAPTOP');
    return res.status(201).json({
      message: 'Account created',
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        businessId: user.businessId,
      },
    });
  } catch (e: any) {
    console.error('[auth.register]', e?.message);
    return res.status(500).json({ error: 'Registration failed' });
  }
};

// ---------- LOGIN ----------
export const login = async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: zodError(parsed.error) });
    }

    const { email, password, deviceType } = parsed.data;
    const emailLower = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: emailLower } });
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken(user.id, user.role, user.businessId);
    await createSession(user.id, deviceType ?? 'LAPTOP');
    await prisma.user
      .update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
      .catch(() => undefined);

    return res.status(200).json({
      message: 'Login successful',
      accessToken,
      refreshToken: '',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        businessId: user.businessId,
        platformRole: user.platformRole,
      },
    });
  } catch (e: any) {
    console.error('[auth.login]', e?.message);
    return res.status(500).json({ error: 'Login failed' });
  }
};

// ---------- REFRESH (placeholder) ----------
export const refresh = async (_req: Request, res: Response) => {
  return res.status(501).json({ error: 'Not implemented' });
};

// ---------- LOGOUT ----------
export const logout = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    if (userId) {
      await prisma.session.deleteMany({ where: { userId } }).catch(() => undefined);
    }
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(200).json({ ok: true });
  }
};

// ---------- ME ----------
export const me = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        businessId: true,
        platformRole: true,
      },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.status(200).json({ user });
  } catch {
    return res.status(500).json({ error: 'Failed to load profile' });
  }
};

// ---------- DELETE ACCOUNT ----------
export const deleteAccount = async (req: any, res: Response) => {
  try {
    const user = req.user;
    if (!user?.businessId) return res.status(400).json({ error: 'No business' });

    const { confirm, password } = req.body || {};
    if (String(confirm || '') !== 'DELETE') {
      return res.status(400).json({
        error: 'Please type DELETE (in capital letters) to confirm account deletion.',
      });
    }
    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        error: 'Password confirmation is required to delete your account.',
      });
    }

    const currentUserId = user.userId || user.id;
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const dbUser = await prisma.user.findUnique({
      where: { id: currentUserId },
      select: { id: true, email: true, passwordHash: true, platformRole: true },
    });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });

    if (dbUser.platformRole === 'PLATFORM_OWNER') {
      return res.status(403).json({
        error: 'Platform owner account cannot be deleted from this endpoint.',
      });
    }

    const ok = await bcrypt.compare(password, dbUser.passwordHash);
    if (!ok) return res.status(400).json({ error: 'Password is incorrect.' });

    await prisma.user.delete({ where: { id: dbUser.id } });
    await prisma.session.deleteMany({ where: { userId: dbUser.id } }).catch(() => undefined);
    await prisma.business.deleteMany({ where: { id: user.businessId } }).catch(() => undefined);

    console.log('[ACCOUNT DELETED]', { userId: dbUser.id, email: dbUser.email });
    return res.status(200).json({ ok: true });
  } catch (e: any) {
    console.error('[auth.deleteAccount]', e?.message);
    return res.status(500).json({ error: 'Failed to delete account' });
  }
};