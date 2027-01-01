import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireExecRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const guard = await requireExecRole(req);
  if ('error' in guard) return guard.error;

  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from')
    ? new Date(searchParams.get('from')!)
    : new Date(Date.now() - 30 * 86400000);
  const to = searchParams.get('to') ? new Date(searchParams.get('to')!) : new Date();
  const state = searchParams.get('state') || undefined;

  const now = new Date();
  const bizWhere: any = {};
  if (state) bizWhere.state = state;

  const [
    totalBusinesses,
    activeBusinesses,
    expiredBusinesses,
    readonlyBusinesses,
    newInPeriod,
    paymentsSuccess,
    paymentsPending,
    paymentsFailed,
    revenueAgg,
    // Paid but not activated: SUCCESSFUL payment exists but subscription not active
    paidNotActivated,
  ] = await Promise.all([
    prisma.business.count({ where: bizWhere }),
    prisma.business.count({
      where: {
        ...bizWhere,
        subscriptionStatus: 'ACTIVE',
        OR: [{ subscriptionEndDate: null }, { subscriptionEndDate: { gt: now } }],
      },
    }),
    prisma.business.count({
      where: { ...bizWhere, subscriptionStatus: 'EXPIRED' },
    }),
    prisma.business.count({
      where: { ...bizWhere, subscriptionStatus: 'READ_ONLY' },
    }),
    prisma.business.count({
      where: { ...bizWhere, createdAt: { gte: from, lte: to } },
    }),
    prisma.subscriptionPayment.count({
      where: {
        status: 'SUCCESSFUL',
        paidAt: { gte: from, lte: to },
        business: bizWhere,
      },
    }),
    prisma.subscriptionPayment.count({
      where: {
        status: 'PENDING',
        createdAt: { gte: from, lte: to },
        business: bizWhere,
      },
    }),
    prisma.subscriptionPayment.count({
      where: {
        status: 'FAILED',
        createdAt: { gte: from, lte: to },
        business: bizWhere,
      },
    }),
    prisma.subscriptionPayment.aggregate({
      where: { status: 'SUCCESSFUL', paidAt: { gte: from, lte: to }, business: bizWhere },
      _sum: { amount: true },
    }),
    prisma.business.count({
      where: {
        ...bizWhere,
        subscriptionStatus: { not: 'ACTIVE' },
        subscriptionPayments: { some: { status: 'SUCCESSFUL' } },
      },
    }),
  ]);

  const successRate =
    paymentsSuccess + paymentsFailed > 0
      ? paymentsSuccess / (paymentsSuccess + paymentsFailed)
      : 0;

  return NextResponse.json({
    environment: process.env.NODE_ENV === 'production' ? 'LIVE' : 'TEST',
    range: { from: from.toISOString(), to: to.toISOString() },
    kpis: {
      totalSubscribers: totalBusinesses,
      activeSubscribers: activeBusinesses,
      inactiveSubscribers: expiredBusinesses + readonlyBusinesses,
      expiredSubscribers: expiredBusinesses,
      readonlySubscribers: readonlyBusinesses,
      newSubscribers: newInPeriod,
      paymentsSuccess,
      paymentsPending,
      paymentsFailed,
      paymentSuccessRate: successRate,
      revenueNgn: Number(revenueAgg._sum.amount ?? 0),
      paidButNotActivated,
    },
  });
}