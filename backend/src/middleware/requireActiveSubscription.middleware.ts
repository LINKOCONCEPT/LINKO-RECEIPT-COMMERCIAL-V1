import { NextFunction, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export async function requireActiveSubscription(
  req: any,
  res: Response,
  next: NextFunction
) {
  try {
    const user = req.user || {};
    const userId = user.userId || user.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        businessId: true,
        business: {
          select: {
            id: true,
            subscriptionStatus: true,
            subscriptionEndDate: true,
            suspendedAt: true,
            suspensionReason: true,
          },
        },
      },
    });

    if (!dbUser || !dbUser.isActive) {
      return res.status(403).json({ error: 'Account is not active' });
    }
    if (!dbUser.business) {
      return res.status(403).json({ error: 'No business attached to account' });
    }

    const b = dbUser.business;
    const now = new Date();

    if (b.suspendedAt) {
      console.log('[AUTH BLOCK]', {
        userId: dbUser.id,
        email: dbUser.email,
        reason: 'SUSPENDED',
        path: req.path,
      });
      return res.status(403).json({
        error: 'Subscription is suspended. Please contact support.',
      });
    }

    if (b.subscriptionStatus !== 'ACTIVE') {
      console.log('[AUTH BLOCK]', {
        userId: dbUser.id,
        email: dbUser.email,
        reason: 'NOT_ACTIVE',
        path: req.path,
      });
      return res.status(403).json({
        error: 'Subscription is not active. Please renew to continue.',
      });
    }

    if (b.subscriptionEndDate && new Date(b.subscriptionEndDate) <= now) {
      console.log('[AUTH BLOCK]', {
        userId: dbUser.id,
        email: dbUser.email,
        reason: 'EXPIRED',
        path: req.path,
      });
      return res.status(403).json({
        error: 'Subscription has expired. Please renew to continue.',
      });
    }

    req.dbUser = dbUser;
    req.business = b;

    return next();
  } catch (e: any) {
    console.error('[requireActiveSubscription]', e?.message);
    return res.status(500).json({ error: 'Subscription check failed' });
  }
}