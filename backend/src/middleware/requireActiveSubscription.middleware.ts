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

    console.log('[REQ_ACTIVE_SUB] entered', {
      path: req.path,
      method: req.method,
      userId,
      email: user.email,
    });

    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        businessId: true,
        platformRole: true,
        isPlatformAdmin: true,
        business: {
          select: {
            id: true,
            subscriptionStatus: true,
            subscriptionEndDate: true,
            trialEndsAt: true,
            suspendedAt: true,
            suspensionReason: true,
          },
        },
      },
    });

    if (!dbUser || !dbUser.isActive) {
      return res.status(403).json({ error: 'Account is not active' });
    }

    // Refinement #1: PLATFORM_OWNER is the rule; email only emergency backup.
    const emergencyOwner = (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase();
    const isOwner =
      dbUser.platformRole === 'PLATFORM_OWNER' ||
      (dbUser.isPlatformAdmin === true && dbUser.platformRole !== 'PLATFORM_SUPPORT') ||
      (emergencyOwner && dbUser.email.toLowerCase() === emergencyOwner);

    if (isOwner) {
      console.log('[AUTH BYPASS]', {
        userId: dbUser.id,
        email: dbUser.email,
        platformRole: dbUser.platformRole,
        isPlatformAdmin: dbUser.isPlatformAdmin,
        reason: 'PLATFORM_OWNER',
        path: req.path,
      });
      req.dbUser = dbUser;
      req.business = dbUser.business || null;
      return next();
    }

    if (!dbUser.business) {
      return res.status(403).json({ error: 'No business attached to account' });
    }

    const b = dbUser.business;
    const now = new Date();

    // Refinement #4: suspended has its own message, distinct from expired
    if (b.suspendedAt) {
      console.log('[AUTH BLOCK]', {
        userId: dbUser.id,
        email: dbUser.email,
        reason: 'SUSPENDED',
        path: req.path,
      });
      return res.status(403).json({
        error: 'Your subscription is suspended. Please contact support to restore access.',
      });
    }

    const expiredByDate =
      b.subscriptionEndDate && new Date(b.subscriptionEndDate) <= now;

    const notActiveStatus = b.subscriptionStatus !== 'ACTIVE';

    if (notActiveStatus || expiredByDate) {
      console.log('[AUTH BLOCK]', {
        userId: dbUser.id,
        email: dbUser.email,
        reason: 'EXPIRED_OR_INACTIVE',
        path: req.path,
      });
      return res.status(403).json({
        error:
          'Your subscription has ended. Your records are safe. Renew to continue creating receipts.',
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
