import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { getOrCreatePlatformConfig } from '../subscription/subscription.service.js';

const configSchema = z.object({
  maxSubscribers: z.number().int().positive().optional(),
  isRegistrationOpen: z.boolean().optional(),
  monthlyPriceNgn: z.number().positive().optional()
});

function getAdminEmails(): string[] {
  const raw = process.env.PLATFORM_ADMIN_EMAIL || 'test@linko.com';
  return raw.split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
}

function assertAdmin(req: any) {
  const email = String(req.user?.email || '').toLowerCase();
  if (!email || !getAdminEmails().includes(email)) {
    const err: any = new Error('Forbidden: Platform admin only');
    err.status = 403;
    throw err;
  }
}

export const getPublicStatus = async (_req: Request, res: Response) => {
  try {
    const config = await getOrCreatePlatformConfig();
    const currentSubscribers = await prisma.business.count({
      where: { subscriptionStatus: { in: ['ACTIVE', 'READ_ONLY'] } }
    });
    res.status(200).json({
      isRegistrationOpen: config.isRegistrationOpen,
      currentSubscribers,
      maxSubscribers: config.maxSubscribers,
      waitlistCount: await prisma.waitlist.count()
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAdminOverview = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const config = await getOrCreatePlatformConfig();
    const [totalBusinesses, activeSubscribers, waitlistCount, recentPayments] = await Promise.all([
      prisma.business.count(),
      prisma.business.count({ where: { subscriptionStatus: 'ACTIVE' } }),
      prisma.waitlist.count(),
      prisma.subscriptionPayment.findMany({ orderBy: { createdAt: 'desc' }, take: 10 })
    ]);
    res.status(200).json({ config, totalBusinesses, activeSubscribers, waitlistCount, recentPayments });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const updateConfig = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const data = configSchema.parse(req.body);
    await getOrCreatePlatformConfig();
    const updated = await prisma.platformConfig.update({ where: { id: 'GLOBAL' }, data });

    await prisma.auditLog.create({
      data: {
        businessId: (req as any).user?.businessId || 'GLOBAL',
        actorId: (req as any).user?.userId || null,
        action: 'platform.config_update',
        entityType: 'PlatformConfig',
        entityId: 'GLOBAL'
      }
    }).catch(() => {});

    res.status(200).json({ message: 'Platform config updated', config: updated });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues });
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const getExecutiveOverview = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const now = new Date();
    const config = await getOrCreatePlatformConfig();

    const [totalSubscribers, activeSubscribers, expiredOrReadOnly, verifiedPaymentsAgg] =
      await Promise.all([
        prisma.business.count(),
        prisma.business.count({
          where: {
            subscriptionStatus: 'ACTIVE',
            OR: [{ subscriptionEndDate: null }, { subscriptionEndDate: { gt: now } }]
          }
        }),
        prisma.business.count({
          where: {
            OR: [
              { subscriptionStatus: { in: ['EXPIRED', 'READ_ONLY'] } },
              { subscriptionEndDate: { lt: now } }
            ]
          }
        }),
        prisma.subscriptionPayment.aggregate({
          where: { status: 'SUCCESSFUL' },
          _count: { id: true },
          _sum: { amount: true }
        })
      ]);

    res.status(200).json({
      cards: {
        totalSubscribers,
        activeSubscriptions: activeSubscribers,
        expiredSubscriptions: expiredOrReadOnly,
        verifiedPayments: {
          count: verifiedPaymentsAgg._count.id || 0,
          totalAmountNgn: Number(verifiedPaymentsAgg._sum.amount || 0)
        }
      },
      executiveControl: {
        subscriberManagement: 'Available',
        paymentVerification: 'Controlled',
        subscriptionAccess: 'Governed',
        securityAndAudit: 'Protected'
      },
      system: {
        isRegistrationOpen: config.isRegistrationOpen,
        maxSubscribers: config.maxSubscribers,
        monthlyPriceNgn: Number(config.monthlyPriceNgn)
      },
      generatedAt: now.toISOString()
    });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const getAdminSubscribers = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const search = req.query.search ? String(req.query.search).trim() : '';

    const businesses = await prisma.business.findMany({
      where: search ? { name: { contains: search, mode: 'insensitive' } } : undefined,
      include: {
        users: {
          where: { role: 'OWNER' },
          select: { id: true, email: true, name: true, phone: true },
          take: 1
        },
        subscriptionPayments: {
          where: { status: 'SUCCESSFUL' },
          orderBy: { paidAt: 'desc' },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const now = new Date();
    const graceMs = 3 * 24 * 60 * 60 * 1000;

    const subscribers = businesses.map((b: any) => {
      const owner = b.users?.[0] || null;
      const latestPayment = b.subscriptionPayments?.[0] || null;
      const end = b.subscriptionEndDate || b.trialEndsAt || null;
      const isExpired = end ? new Date(end).getTime() < now.getTime() : false;
      const inGrace = isExpired && end ? now.getTime() - new Date(end).getTime() <= graceMs : false;

      let accessStatus = 'ACTIVE';
      if (b.subscriptionStatus === 'READ_ONLY') accessStatus = 'READ_ONLY';
      else if (isExpired && inGrace) accessStatus = 'GRACE_PERIOD';
      else if (isExpired) accessStatus = 'EXPIRED';

      return {
        businessId: b.id,
        businessName: b.name,
        businessPhone: b.phone,
        ownerName: owner?.name || '—',
        ownerEmail: owner?.email || '—',
        ownerPhone: owner?.phone || b.phone || '—',
        plan: '1-Month',
        planAmountNgn: latestPayment ? Number(latestPayment.amount) : 1670,
        datePaid: latestPayment?.paidAt ? latestPayment.paidAt.toISOString() : null,
        paymentMethod: latestPayment?.flutterwaveId ? 'Flutterwave' : latestPayment ? 'Card / Transfer / POS' : '—',
        subscriptionStatus: b.subscriptionStatus,
        accessStatus,
        nextRenewalDate: end ? new Date(end).toISOString() : null,
        createdAt: b.createdAt.toISOString()
      };
    });

    const summary = {
      totalSubscribers: subscribers.length,
      activeSubscribers: subscribers.filter((s: any) => s.accessStatus === 'ACTIVE' || s.accessStatus === 'GRACE_PERIOD').length,
      expiredSubscribers: subscribers.filter((s: any) => s.accessStatus === 'EXPIRED' || s.accessStatus === 'READ_ONLY').length
    };

    res.status(200).json({ summary, subscribers });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const getExecutivePayments = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const payments = await prisma.subscriptionPayment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { business: { select: { id: true, name: true, phone: true } } }
    });

    const successful = payments.filter((p: any) => p.status === 'SUCCESSFUL');
    const pending = payments.filter((p: any) => p.status === 'PENDING');
    const failed = payments.filter((p: any) => p.status === 'FAILED');

    res.status(200).json({
      summary: {
        verifiedCount: successful.length,
        verifiedTotalNgn: successful.reduce((s: number, p: any) => s + Number(p.amount), 0),
        pendingCount: pending.length,
        failedCount: failed.length
      },
      payments: payments.map((p: any) => ({
        id: p.id,
        businessId: p.businessId,
        businessName: p.business?.name || 'Unknown business',
        amountNgn: Number(p.amount),
        currency: p.currency,
        reference: p.reference,
        flutterwaveId: p.flutterwaveId,
        status: p.status,
        plan: p.plan,
        paidAt: p.paidAt ? p.paidAt.toISOString() : null,
        createdAt: p.createdAt.toISOString()
      }))
    });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const getExecutiveGovernance = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const config = await getOrCreatePlatformConfig();

    res.status(200).json({
      plans: [
        { code: 'MONTHLY', label: '1-Month', priceNgn: Number(config.monthlyPriceNgn), status: 'ACTIVE' },
        { code: 'SIX_MONTH', label: '6-Month', priceNgn: null, status: 'COMING_SOON' },
        { code: 'ONE_YEAR', label: '1-Year', priceNgn: null, status: 'COMING_SOON' }
      ],
      rules: {
        trialDays: 7,
        trialOnceOnly: true,
        renewalWarningDays: 3,
        gracePeriodDays: 3,
        readOnlyAfterGrace: true,
        readOnlyViewOnly: true
      },
      platformConfig: {
        isRegistrationOpen: config.isRegistrationOpen,
        maxSubscribers: config.maxSubscribers,
        monthlyPriceNgn: Number(config.monthlyPriceNgn)
      }
    });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const getExecutiveAudit = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { business: { select: { name: true } } }
    });

    res.status(200).json({
      logs: logs.map((l: any) => ({
        id: l.id,
        businessId: l.businessId,
        businessName: l.business?.name || '—',
        actorId: l.actorId,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        ipAddress: l.ipAddress,
        createdAt: l.createdAt.toISOString()
      }))
    });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const getExecutivePerformance = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const now = new Date();
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalSubscribers, newSubscribersLast30Days, totalPayments, successfulPayments, revenueAgg] =
      await Promise.all([
        prisma.business.count(),
        prisma.business.count({ where: { createdAt: { gte: last30Days } } }),
        prisma.subscriptionPayment.count(),
        prisma.subscriptionPayment.count({ where: { status: 'SUCCESSFUL' } }),
        prisma.subscriptionPayment.aggregate({
          where: { status: 'SUCCESSFUL' },
          _sum: { amount: true }
        })
      ]);

    const successRate = totalPayments > 0 ? Math.round((successfulPayments / totalPayments) * 100) : 0;

    res.status(200).json({
      metrics: {
        totalSubscribers,
        newSubscribersLast30Days,
        revenueCollectedNgn: Number(revenueAgg._sum.amount || 0),
        paymentSuccessRatePercent: successRate,
        successfulPayments,
        totalPaymentAttempts: totalPayments
      },
      generatedAt: now.toISOString()
    });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const getExecutiveSettings = async (req: Request, res: Response) => {
  try {
    assertAdmin(req);
    const config = await getOrCreatePlatformConfig();

    res.status(200).json({
      company: {
        legalName: 'LINKOCONCEPT LTD',
        rcNumber: 'RC 10040021',
        product: 'LINKO RECEIPT',
        motto: 'Built with intention. Structured with discipline. Designed to last.'
      },
      provider: {
        name: 'Flutterwave',
        configured: Boolean(process.env.FLW_SECRET_KEY),
        publicKeyConfigured: Boolean(process.env.FLW_PUBLIC_KEY),
        webhookHashConfigured: Boolean(process.env.FLW_WEBHOOK_HASH),
        apiKeysExposed: false
      },
      administration: {
        adminEmailsConfigured: getAdminEmails().length,
        registrationOpen: config.isRegistrationOpen,
        maxSubscribers: config.maxSubscribers
      },
      system: {
        backendStatus: 'Running',
        database: 'Neon PostgreSQL (Prisma)',
        serverTimeUtc: new Date().toISOString()
      }
    });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

