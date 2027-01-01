import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireExecRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const guard = await requireExecRole(req);
  if ('error' in guard) return guard.error;

  const { searchParams } = new URL(req.url);
  const state = searchParams.get('state') || undefined;
  const bucket = searchParams.get('bucket') || 'all';
  const q = (searchParams.get('q') || '').trim();
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') || 25)));
  const now = new Date();

  const where: any = { AND: [] };
  if (state && state !== 'Unknown') where.AND.push({ state });
  if (state === 'Unknown') where.AND.push({ OR: [{ state: null }, { state: '' }] });
  if (q) {
    where.AND.push({
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { subscriptionPayments: { some: { reference: { contains: q, mode: 'insensitive' } } } },
      ],
    });
  }

  if (bucket === 'active') {
    where.AND.push({
      subscriptionStatus: 'ACTIVE',
      OR: [{ subscriptionEndDate: null }, { subscriptionEndDate: { gt: now } }],
    });
  } else if (bucket === 'inactive') {
    where.AND.push({
      OR: [
        { subscriptionStatus: { in: ['EXPIRED', 'READ_ONLY'] } },
        { subscriptionEndDate: { lt: now } },
      ],
    });
  } else if (bucket === 'pending') {
    where.AND.push({
      subscriptionStatus: { not: 'ACTIVE' },
      subscriptionPayments: { some: { status: 'SUCCESSFUL' } },
    });
  }

  if (where.AND.length === 0) delete where.AND;

  const [items, total] = await Promise.all([
    prisma.business.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        state: true,
        createdAt: true,
        subscriptionStatus: true,
        subscriptionEndDate: true,
        users: {
          where: { role: 'OWNER' },
          take: 1,
          select: { email: true, name: true },
        },
        subscriptionPayments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            reference: true,
            amount: true,
            status: true,
            paidAt: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.business.count({ where }),
  ]);

  return NextResponse.json({ items, total, page, pageSize });
}