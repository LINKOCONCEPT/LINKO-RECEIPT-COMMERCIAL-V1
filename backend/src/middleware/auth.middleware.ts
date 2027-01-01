import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

export async function requireActiveSubscription(req: any, res: Response, next: NextFunction) {
  try {
    const user = req.user || {};
    const userId = user.userId || user.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, isActive: true, businessId: true,
        business: {
          select: {
            id: true, subscriptionStatus: true, subscriptionEndDate: true,
            suspendedAt: true, suspensionReason: true,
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
      return res.status(403).json({
        error: 'Subscription is suspended. Please contact support.',
      });
    }
    if (b.subscriptionStatus !== 'ACTIVE') {
      return res.status(403).json({
        error: 'Subscription is not active. Please renew to continue.',
      });
    }
    if (b.subscriptionEndDate && new Date(b.subscriptionEndDate) <= now) {
      return res.status(403).json({
        error: 'Subscription has expired. Please renew to continue.',
      });
    }

    req.dbUser = dbUser;
    req.business = b;

    return next();
  } catch (e) {
    return res.status(500).json({ error: 'Subscription check failed' });
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role: string; businessId: string };
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || !user.isActive) return res.status(401).json({ error: 'Unauthorized: User inactive' });
    (req as any).user = { ...decoded, email: user.email };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requirePlatformAdmin = (req: any, res: any, next: any) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!user.isPlatformAdmin) {
    return res.status(403).json({ error: 'Forbidden — platform admin only' });
  }
  next();
};
