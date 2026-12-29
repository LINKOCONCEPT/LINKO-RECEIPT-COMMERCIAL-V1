import { NextFunction, Response } from 'express';
import { prisma } from '../lib/prisma.js';

type PlatformRoleResolved = 'PLATFORM_OWNER' | 'PLATFORM_SUPPORT' | 'NONE';

async function resolvePlatformRole(req: any): Promise<PlatformRoleResolved> {
  const user = req.user || {};
  const id = user.userId || user.id;
  const email = user.email;

  let dbUser: any = null;
  if (id) {
    dbUser = await prisma.user.findUnique({
      where: { id },
      select: { platformRole: true, isPlatformAdmin: true, email: true, role: true },
    });
  } else if (email) {
    dbUser = await prisma.user.findUnique({
      where: { email },
      select: { platformRole: true, isPlatformAdmin: true, email: true, role: true },
    });
  }

  if (!dbUser) return 'NONE';
  if (dbUser.platformRole === 'PLATFORM_OWNER' || dbUser.platformRole === 'PLATFORM_SUPPORT') {
    return dbUser.platformRole;
  }
  if (dbUser.isPlatformAdmin) return 'PLATFORM_OWNER';
  return 'NONE';
}

async function ensureActorEmail(req: any) {
  if (!req.user) return;
  if (req.user.email) return;
  const id = req.user.userId || req.user.id;
  if (!id) return;
  const u = await prisma.user.findUnique({ where: { id }, select: { email: true } });
  if (u) req.user.email = u.email;
}

export async function requirePlatformAccess(req: any, res: Response, next: NextFunction) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const role = await resolvePlatformRole(req);
    if (role === 'NONE') return res.status(403).json({ error: 'Forbidden — platform admin only' });
    req.platformRole = role;
    await ensureActorEmail(req);
    next();
  } catch (e) {
    return res.status(500).json({ error: 'Platform authorization failed' });
  }
}

export async function requirePlatformOwner(req: any, res: Response, next: NextFunction) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const role = await resolvePlatformRole(req);
    if (role !== 'PLATFORM_OWNER') {
      return res.status(403).json({ error: 'Forbidden — platform owner only' });
    }
    req.platformRole = role;
    await ensureActorEmail(req);
    next();
  } catch (e) {
    return res.status(500).json({ error: 'Platform authorization failed' });
  }
}