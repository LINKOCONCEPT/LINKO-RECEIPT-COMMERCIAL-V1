import { NextRequest, NextResponse } from 'next/server';
import type { Role } from '@prisma/client';
import { prisma } from './prisma';

export type SessionUser = {
  id: string;
  email: string;
  role: Role;
  businessId: string;
};

/**
 * DEV fallback: returns first OWNER user. Wire real session before launch.
 * Production: require EXEC_ADMIN_EMAILS env var, match against session email.
 */
export async function getSessionUser(req: NextRequest): Promise<SessionUser | null> {
  // ── REAL AUTH (uncomment + wire) ────────────────────────────
  // import { getServerSession } from 'next-auth';
  // import { authOptions } from '@/app/api/auth/[...nextauth]/route';
  // const s = await getServerSession(authOptions);
  // if (!s?.user?.email) return null;
  // const u = await prisma.user.findUnique({ where: { email: s.user.email } });
  // if (!u) return null;
  // return { id: u.id, email: u.email, role: u.role, businessId: u.businessId };

  // ── DEV FALLBACK ────────────────────────────────────────────
  if (process.env.NODE_ENV !== 'production' && process.env.EXEC_DEV_AUTH !== 'off') {
    // Optional cookie override for testing different users
    const devEmail = req.cookies.get('dev-as')?.value;
    if (devEmail) {
      const u = await prisma.user.findUnique({ where: { email: devEmail } });
      if (u) return { id: u.id, email: u.email, role: u.role, businessId: u.businessId };
    }

    // Default: first OWNER (platform admin stand-in)
    const owner = await prisma.user.findFirst({
      where: { role: 'OWNER' },
      orderBy: { createdAt: 'asc' },
    });
    if (owner) {
      return { id: owner.id, email: owner.email, role: owner.role, businessId: owner.businessId };
    }
  }

  // ── PRODUCTION allowlist ────────────────────────────────────
  const allow = (process.env.EXEC_ADMIN_EMAILS || '').split(',').map((e) => e.trim()).filter(Boolean);
  if (allow.length) {
    // TODO: get email from real session; here we stop
    return null;
  }

  return null;
}

export async function requireExecRole(
  req: NextRequest,
  allowed: Role[] = ['OWNER'],
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await getSessionUser(req);
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!allowed.includes(user.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { user };
}