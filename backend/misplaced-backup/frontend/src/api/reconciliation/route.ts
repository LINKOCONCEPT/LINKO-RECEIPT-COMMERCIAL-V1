import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireExecRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const guard = await requireExecRole(req);
  if ('error' in guard) return guard.error;

  const items = await prisma.subscriptionPayment.findMany({
    where: { status: 'SUCCESSFUL' },
    orderBy: { paidAt: 'desc' },
    take: 200,
    include: {
      business: {
        select: {
          id: true,
          name: true,
          email: true,
          state: true,
          subscriptionStatus: true,
          subscriptionEndDate: true,
        },
      },
    },
  });

  // Filter: business subscription not active despite SUCCESSFUL payment
  const now = Date.now();
  const stuck = items.filter((p) => {
    const b = p.business;
    const end = b.subscriptionEndDate ? new Date(b.subscriptionEndDate).getTime() : null;
    const isActive = b.subscriptionStatus === 'ACTIVE' && (end === null || end > now);
    return !isActive;
  });

  return NextResponse.json({ items: stuck });
}