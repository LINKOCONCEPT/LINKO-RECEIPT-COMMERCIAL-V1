import { Router, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { prisma } from '../../lib/prisma.js';
import * as settingsController from './settings.controller.js';

const router = Router();

const SAFE_PROFILE_FIELDS = ['phone', 'address', 'cacNumber', 'businessCategory'];

async function guardLockedFields(req: any, res: Response, next: NextFunction) {
  try {
    const body = req.body || {};
    const lockedFieldsTouched = Object.keys(body).some(
      (k) => !SAFE_PROFILE_FIELDS.includes(k)
    );
    if (!lockedFieldsTouched) return next();

    const userId = req.user?.userId || req.user?.id;
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        platformRole: true,
        isPlatformAdmin: true,
        business: {
          select: {
            subscriptionStatus: true,
            subscriptionEndDate: true,
            trialEndsAt: true,
            suspendedAt: true,
          },
        },
      },
    });

    const isOwner =
      dbUser?.platformRole === 'PLATFORM_OWNER' || dbUser?.isPlatformAdmin === true;
    const b = dbUser?.business;
    const now = new Date();

    const active =
      b &&
      !b.suspendedAt &&
      b.subscriptionStatus === 'ACTIVE' &&
      (!b.subscriptionEndDate || new Date(b.subscriptionEndDate) > now) &&
      (!b.trialEndsAt || new Date(b.trialEndsAt) > now);

    if (!isOwner && !active) {
      return res.status(403).json({
        error:
          'Your subscription has ended. You can still update phone, address and RC number. Renew to unlock branding and receipt settings.',
      });
    }
    return next();
  } catch (e) {
    return res.status(500).json({ error: 'Settings check failed' });
  }
}

router.get('/', requireAuth, settingsController.getSettings);
router.patch('/', requireAuth, guardLockedFields, settingsController.updateSettings);

export default router;