import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Request, Response } from 'express';
import { prisma } from '../../lib/prisma.js';
import { writeAudit } from '../../lib/audit-log.js';

const FLW_SECRET_KEY = process.env.FLW_SECRET_KEY || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM = process.env.RESEND_FROM || 'LINKO Receipt <noreply@linkoreceipt.com.ng>';
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://linkoreceipt.com.ng';
const JWT_SECRET = process.env.JWT_SECRET || '';
const APP_ENV = process.env.APP_ENV || 'live';

function num(v: any, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function actorOf(req: any) {
  return { id: req.user?.userId || req.user?.id || null, email: req.user?.email || null };
}

function effectiveAccess(b: any, now = new Date()) {
  if (!b) return false;
  if (b.suspendedAt) return false;
  if (b.subscriptionStatus !== 'ACTIVE') return false;
  if (b.subscriptionEndDate && new Date(b.subscriptionEndDate).getTime() <= now.getTime()) return false;
  return true;
}

function bucketOf(b: any, latestPaymentStatus?: string | null) {
  const now = new Date();
  if (b.suspendedAt) return 'suspended';
  if (effectiveAccess(b, now)) return 'active';
  if (latestPaymentStatus === 'SUCCESSFUL') return 'pending_activation';
  return 'inactive';
}

function addDays(date: Date, days: number) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function addMonths(date: Date, months: number) {
  const d = new Date(date.getTime());
  d.setMonth(d.getMonth() + months);
  return d;
}

async function findBusinessOr404(id: string, res: Response) {
  const business = await prisma.business.findUnique({ where: { id } });
  if (!business) {
    res.status(404).json({ error: 'Business not found' });
    return null;
  }
  return business;
}

// ---------- LIST SUBSCRIBERS ----------
export const listSubscribers = async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q || '').trim();
    const state = String(req.query.state || '').trim();
    const bucket = String(req.query.bucket || 'all');
    const page = Math.max(1, num(req.query.page, 1));
    const pageSize = Math.min(100, Math.max(1, num(req.query.pageSize, 25)));
    const now = new Date();

    const AND: any[] = [{ environment: APP_ENV }];
    if (state) AND.push({ state });
    if (q) {
      AND.push({
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
          { phone: { contains: q, mode: 'insensitive' } },
          {
            subscriptionPayments: {
              some: { reference: { contains: q, mode: 'insensitive' } },
            },
          },
        ],
      });
    }

    if (bucket === 'active') {
      AND.push({ suspendedAt: null });
      AND.push({ subscriptionStatus: 'ACTIVE' });
      AND.push({
        OR: [{ subscriptionEndDate: null }, { subscriptionEndDate: { gt: now } }],
      });
    } else if (bucket === 'suspended') {
      AND.push({ suspendedAt: { not: null } });
    } else if (bucket === 'inactive') {
      AND.push({ suspendedAt: null });
      AND.push({
        OR: [
          { subscriptionStatus: { in: ['EXPIRED', 'READ_ONLY'] } },
          { subscriptionEndDate: { lt: now } },
        ],
      });
    } else if (bucket === 'pending') {
      AND.push({ suspendedAt: null });
      AND.push({ subscriptionPayments: { some: { status: 'SUCCESSFUL' } } });
      AND.push({
        NOT: {
          AND: [
            { subscriptionStatus: 'ACTIVE' },
            { OR: [{ subscriptionEndDate: null }, { subscriptionEndDate: { gt: now } }] },
          ],
        },
      });
    }

    const where: any = { AND };

    const [items, total] = await Promise.all([
      prisma.business.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          users: {
            where: { role: 'OWNER' },
            take: 1,
            select: { id: true, email: true, name: true, emailVerified: true, lastLoginAt: true },
          },
          subscriptionPayments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              reference: true,
              amount: true,
              status: true,
              plan: true,
              paidAt: true,
              createdAt: true,
              refundStatus: true,
            },
          },
          _count: { select: { receipts: true } },
        },
      }),
      prisma.business.count({ where }),
    ]);

    const mapped = items.map((b: any) => {
      const latest = b.subscriptionPayments?.[0] || null;
      return {
        id: b.id,
        name: b.name,
        email: b.email,
        phone: b.phone,
        state: b.state,
        subscriptionStatus: b.subscriptionStatus,
        subscriptionEndDate: b.subscriptionEndDate,
        suspendedAt: b.suspendedAt,
        suspensionReason: b.suspensionReason,
        effectiveAccess: effectiveAccess(b),
        bucket: bucketOf(b, latest?.status),
        owner: b.users?.[0] || null,
        lastPayment: latest,
        receiptsCount: b._count?.receipts ?? 0,
        createdAt: b.createdAt,
      };
    });

    return res.json({ items: mapped, total, page, pageSize });
  } catch (e: any) {
    console.error('[exec.listSubscribers]', e?.message);
    return res.status(500).json({ error: 'Failed to list subscribers' });
  }
};

// ---------- SUBSCRIBER DETAIL / SUPPORT VIEW ----------
export const getSubscriberDetail = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const business = await prisma.business.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            isActive: true,
            emailVerified: true,
            emailVerifiedAt: true,
            lastLoginAt: true,
            createdAt: true,
          },
        },
        subscriptionPayments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        _count: { select: { receipts: true } },
      },
    });
    if (!business) return res.status(404).json({ error: 'Business not found' });

    const audits = await prisma.auditLog.findMany({
      where: { businessId: id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    const latestPayment = business.subscriptionPayments?.[0] || null;
    const owner = business.users.find((u: any) => u.role === 'OWNER') || business.users[0] || null;

    return res.json({
      business: {
        id: business.id,
        name: business.name,
        email: business.email,
        phone: business.phone,
        state: business.state,
        address: business.address,
        subscriptionStatus: business.subscriptionStatus,
        subscriptionEndDate: business.subscriptionEndDate,
        trialEndsAt: business.trialEndsAt,
        gracePeriodEndsAt: business.gracePeriodEndsAt,
        suspendedAt: business.suspendedAt,
        suspendedBy: business.suspendedBy,
        suspensionReason: business.suspensionReason,
        suspensionStartedAt: business.suspensionStartedAt,
        environment: business.environment,
        effectiveAccess: effectiveAccess(business),
        bucket: bucketOf(business, latestPayment?.status),
        receiptsCount: business._count?.receipts ?? 0,
        createdAt: business.createdAt,
      },
      owner,
      users: business.users,
      payments: business.subscriptionPayments,
      audits,
    });
  } catch (e: any) {
    console.error('[exec.getSubscriberDetail]', e?.message);
    return res.status(500).json({ error: 'Failed to load subscriber detail' });
  }
};

// ---------- SUSPEND ----------
export const suspendSubscriber = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const reason = String(req.body?.reason || '').trim();
    if (!reason) return res.status(400).json({ error: 'Suspension reason is required' });

    const business = await findBusinessOr404(id, res);
    if (!business) return;

    const now = new Date();
    const before = {
      suspendedAt: business.suspendedAt,
      suspensionReason: business.suspensionReason,
      suspensionStartedAt: business.suspensionStartedAt,
    };

    const updated = await prisma.business.update({
      where: { id },
      data: {
        suspendedAt: business.suspendedAt || now,
        suspendedBy: actorOf(req).id || actorOf(req).email || null,
        suspensionReason: reason,
        suspensionStartedAt: business.suspensionStartedAt || now,
      },
    });

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: id,
      action: 'subscription.suspend',
      entityType: 'Business',
      entityId: id,
      reason,
      before,
      after: {
        suspendedAt: updated.suspendedAt,
        suspensionReason: updated.suspensionReason,
        suspensionStartedAt: updated.suspensionStartedAt,
      },
    });

    return res.json({
      ok: true,
      business: {
        id: updated.id,
        suspendedAt: updated.suspendedAt,
        suspensionReason: updated.suspensionReason,
        effectiveAccess: effectiveAccess(updated),
      },
    });
  } catch (e: any) {
    console.error('[exec.suspendSubscriber]', e?.message);
    return res.status(500).json({ error: 'Failed to suspend subscriber' });
  }
};

// ---------- RESUME ----------
export const resumeSubscriber = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const extendBySuspensionDays = Boolean(req.body?.extendBySuspensionDays);
    const reason = String(req.body?.reason || '').trim() || null;

    const business = await findBusinessOr404(id, res);
    if (!business) return;

    const now = new Date();
    let newEnd = business.subscriptionEndDate ? new Date(business.subscriptionEndDate) : null;

    if (extendBySuspensionDays && business.suspensionStartedAt) {
      const start = new Date(business.suspensionStartedAt);
      const ms = Math.max(0, now.getTime() - start.getTime());
      const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
      if (newEnd) newEnd = addDays(newEnd, days);
    }

    const before = {
      suspendedAt: business.suspendedAt,
      suspensionStartedAt: business.suspensionStartedAt,
      subscriptionEndDate: business.subscriptionEndDate,
    };

    const updated = await prisma.business.update({
      where: { id },
      data: {
        suspendedAt: null,
        suspendedBy: null,
        suspensionReason: null,
        suspensionStartedAt: null,
        subscriptionEndDate: newEnd,
      },
    });

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: id,
      action: 'subscription.resume',
      entityType: 'Business',
      entityId: id,
      reason,
      before,
      after: {
        suspendedAt: null,
        suspensionStartedAt: null,
        subscriptionEndDate: updated.subscriptionEndDate,
      },
      metadata: { extendBySuspensionDays },
    });

    return res.json({
      ok: true,
      business: {
        id: updated.id,
        subscriptionEndDate: updated.subscriptionEndDate,
        effectiveAccess: effectiveAccess(updated),
      },
    });
  } catch (e: any) {
    console.error('[exec.resumeSubscriber]', e?.message);
    return res.status(500).json({ error: 'Failed to resume subscriber' });
  }
};

// ---------- ACTIVATE ----------
export const activateSubscriber = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const months = Math.max(1, num(req.body?.months, 1));
    const reason = String(req.body?.reason || '').trim() || null;

    const business = await findBusinessOr404(id, res);
    if (!business) return;

    const now = new Date();
    const base =
      business.subscriptionEndDate && new Date(business.subscriptionEndDate) > now
        ? new Date(business.subscriptionEndDate)
        : now;
    const newEnd = addMonths(base, months);

    const before = {
      subscriptionStatus: business.subscriptionStatus,
      subscriptionEndDate: business.subscriptionEndDate,
      suspendedAt: business.suspendedAt,
    };

    const updated = await prisma.business.update({
      where: { id },
      data: {
        subscriptionStatus: 'ACTIVE',
        subscriptionEndDate: newEnd,
        suspendedAt: null,
        suspendedBy: null,
        suspensionReason: null,
        suspensionStartedAt: null,
        gracePeriodEndsAt: null,
      },
    });

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: id,
      action: 'subscription.activate',
      entityType: 'Business',
      entityId: id,
      reason,
      before,
      after: {
        subscriptionStatus: updated.subscriptionStatus,
        subscriptionEndDate: updated.subscriptionEndDate,
        suspendedAt: null,
      },
      metadata: { months },
    });

    return res.json({
      ok: true,
      business: {
        id: updated.id,
        subscriptionStatus: updated.subscriptionStatus,
        subscriptionEndDate: updated.subscriptionEndDate,
        effectiveAccess: effectiveAccess(updated),
      },
    });
  } catch (e: any) {
    console.error('[exec.activateSubscriber]', e?.message);
    return res.status(500).json({ error: 'Failed to activate subscriber' });
  }
};

// ---------- EXTEND ----------
export const extendSubscriber = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const days = num(req.body?.days, 0);
    const reason = String(req.body?.reason || '').trim();
    if (!days || days <= 0) return res.status(400).json({ error: 'days must be greater than 0' });
    if (!reason) return res.status(400).json({ error: 'Reason is required' });

    const business = await findBusinessOr404(id, res);
    if (!business) return;

    const now = new Date();
    const base =
      business.subscriptionEndDate && new Date(business.subscriptionEndDate) > now
        ? new Date(business.subscriptionEndDate)
        : now;
    const newEnd = addDays(base, days);

    const before = { subscriptionEndDate: business.subscriptionEndDate };
    const updated = await prisma.business.update({
      where: { id },
      data: { subscriptionEndDate: newEnd },
    });

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: id,
      action: 'subscription.extend',
      entityType: 'Business',
      entityId: id,
      reason,
      before,
      after: { subscriptionEndDate: updated.subscriptionEndDate },
      metadata: { days },
    });

    return res.json({
      ok: true,
      business: {
        id: updated.id,
        subscriptionEndDate: updated.subscriptionEndDate,
        effectiveAccess: effectiveAccess(updated),
      },
    });
  } catch (e: any) {
    console.error('[exec.extendSubscriber]', e?.message);
    return res.status(500).json({ error: 'Failed to extend subscriber' });
  }
};

// ---------- RESEND VERIFICATION ----------
export const resendVerification = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const business = await prisma.business.findUnique({
      where: { id },
      include: { users: { where: { role: 'OWNER' }, take: 1 } },
    });
    if (!business) return res.status(404).json({ error: 'Business not found' });
    const owner = business.users?.[0];
    if (!owner) return res.status(404).json({ error: 'Owner user not found' });

    const token = jwt.sign(
      { userId: owner.id, email: owner.email, purpose: 'email-verify' },
      JWT_SECRET,
      { expiresIn: '24h' },
    );
    const link = `${FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;

    let sent = false;
    if (RESEND_API_KEY) {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: RESEND_FROM,
          to: [owner.email],
          subject: 'Verify your LINKO Receipt email',
          html: `<p>Hello ${owner.name || ''},</p><p>Verify your email using the link below. It expires in 24 hours.</p><p><a href="${link}">${link}</a></p>`,
        }),
      });
      sent = resp.ok;
      if (!resp.ok) {
        const detail = await resp.text().catch(() => '');
        console.error('[resendVerification] Resend failed', resp.status, detail.slice(0, 200));
      }
    } else {
      console.warn('[resendVerification] RESEND_API_KEY missing; link:', link);
    }

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: id,
      action: 'support.resend_verification',
      entityType: 'User',
      entityId: owner.id,
      metadata: { email: owner.email, sent },
    });

    return res.json({ ok: true, sent, email: owner.email, ...(process.env.NODE_ENV !== 'production' ? { link } : {}) });
  } catch (e: any) {
    console.error('[exec.resendVerification]', e?.message);
    return res.status(500).json({ error: 'Failed to resend verification' });
  }
};

// ---------- GENERATE RESET LINK ----------
export const generateResetLink = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const business = await prisma.business.findUnique({
      where: { id },
      include: { users: { where: { role: 'OWNER' }, take: 1 } },
    });
    if (!business) return res.status(404).json({ error: 'Business not found' });
    const owner = business.users?.[0];
    if (!owner) return res.status(404).json({ error: 'Owner user not found' });

    const raw = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(raw).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: { userId: owner.id, tokenHash, expiresAt },
    });

    const link = `${FRONTEND_URL}/reset-password?token=${raw}`;

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: id,
      action: 'support.password_reset_link',
      entityType: 'User',
      entityId: owner.id,
      metadata: { email: owner.email, expiresAt },
    });

    return res.json({ ok: true, email: owner.email, expiresAt, link });
  } catch (e: any) {
    console.error('[exec.generateResetLink]', e?.message);
    return res.status(500).json({ error: 'Failed to generate reset link' });
  }
};

// ---------- SUPPORT NOTES ----------
export const addSupportNote = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const note = String(req.body?.note || '').trim();
    if (!note) return res.status(400).json({ error: 'Note is required' });

    const business = await findBusinessOr404(id, res);
    if (!business) return;

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: id,
      action: 'support.note',
      entityType: 'Business',
      entityId: id,
      metadata: { note },
    });

    return res.json({ ok: true });
  } catch (e: any) {
    console.error('[exec.addSupportNote]', e?.message);
    return res.status(500).json({ error: 'Failed to add note' });
  }
};

// ---------- RECONCILIATION ----------
export const getReconciliation = async (_req: Request, res: Response) => {
  try {
    const payments = await prisma.subscriptionPayment.findMany({
      where: { status: 'SUCCESSFUL', environment: APP_ENV },
      orderBy: { paidAt: 'desc' },
      take: 200,
      include: {
        business: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            state: true,
            subscriptionStatus: true,
            subscriptionEndDate: true,
            suspendedAt: true,
            suspensionReason: true,
          },
        },
      },
    });

    const stuck = payments.filter((p: any) => !effectiveAccess(p.business));

    return res.json({
      items: stuck.map((p: any) => ({
        id: p.id,
        reference: p.reference,
        amount: p.amount,
        currency: p.currency,
        plan: p.plan,
        status: p.status,
        paidAt: p.paidAt,
        refundStatus: p.refundStatus,
        business: p.business,
        effectiveAccess: effectiveAccess(p.business),
      })),
    });
  } catch (e: any) {
    console.error('[exec.getReconciliation]', e?.message);
    return res.status(500).json({ error: 'Failed to load reconciliation' });
  }
};

// ---------- REFUND INITIATE ----------
export const refundPayment = async (req: Request, res: Response) => {
  try {
    const reference = String(req.params.ref);
    const reason = String(req.body?.reason || '').trim();
    if (!reason) return res.status(400).json({ error: 'Refund reason is required' });

    const payment = await prisma.subscriptionPayment.findUnique({ where: { reference } });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    if (payment.status !== 'SUCCESSFUL') {
      return res.status(400).json({ error: `Cannot refund payment in status ${payment.status}` });
    }
    if (payment.refundStatus === 'REFUND_PENDING') {
      return res.status(409).json({ error: 'Refund already pending' });
    }
    if (!payment.flutterwaveId) {
      return res.status(400).json({ error: 'Payment has no flutterwaveId' });
    }
    if (!FLW_SECRET_KEY) {
      return res.status(400).json({ error: 'Flutterwave key not configured' });
    }

    const alreadyRefunded = Number(payment.refundedAmount || 0);
    const remaining = Number(payment.amount) - alreadyRefunded;
    const requested = req.body?.amount ? num(req.body.amount, remaining) : remaining;
    if (requested <= 0 || requested > remaining) {
      return res.status(400).json({ error: 'Invalid refund amount' });
    }

    const idem = `refund-${reference}-${requested}-${Date.now()}`;
    const before = {
      refundStatus: payment.refundStatus,
      refundedAmount: payment.refundedAmount,
      refundedAt: payment.refundedAt,
      refundReason: payment.refundReason,
    };

    let flwRef: string | null = null;
    try {
      const flwResp = await fetch(
        `https://api.flutterwave.com/v3/transactions/${payment.flutterwaveId}/refund`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${FLW_SECRET_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ amount: requested }),
        },
      );
      const flwData: any = await flwResp.json().catch(() => ({}));
      if (!flwResp.ok || flwData?.status !== 'success') {
        const msg = flwData?.message || `Flutterwave refund failed (${flwResp.status})`;
        await prisma.subscriptionPayment.update({
          where: { reference },
          data: {
            refundStatus: 'REFUND_FAILED',
            refundReason: reason,
            refundIdempotencyKey: idem,
          },
        });
        await writeAudit({
          req,
          actor: actorOf(req),
          businessId: payment.businessId,
          action: 'payment.refund.initiate',
          entityType: 'SubscriptionPayment',
          entityId: payment.id,
          reason,
          before,
          after: { refundStatus: 'REFUND_FAILED' },
          metadata: { reference, requested, flwStatus: flwResp.status, flwMessage: msg },
          result: 'FAILED',
        });
        return res.status(502).json({ error: msg });
      }
      flwRef = String(flwData?.data?.id || flwData?.data?.reference || '') || null;
    } catch (e: any) {
      await prisma.subscriptionPayment.update({
        where: { reference },
        data: { refundStatus: 'REFUND_FAILED', refundReason: reason, refundIdempotencyKey: idem },
      });
      await writeAudit({
        req,
        actor: actorOf(req),
        businessId: payment.businessId,
        action: 'payment.refund.initiate',
        entityType: 'SubscriptionPayment',
        entityId: payment.id,
        reason,
        before,
        after: { refundStatus: 'REFUND_FAILED' },
        metadata: { reference, requested, error: e?.message },
        result: 'FAILED',
      });
      return res.status(502).json({ error: 'Flutterwave refund request failed' });
    }

    const updated = await prisma.subscriptionPayment.update({
      where: { reference },
      data: {
        refundStatus: 'REFUND_PENDING',
        refundReference: flwRef,
        refundedAmount: requested,
        refundReason: reason,
        refundedBy: actorOf(req).id || actorOf(req).email || null,
        refundIdempotencyKey: idem,
      },
    });

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: payment.businessId,
      action: 'payment.refund.initiate',
      entityType: 'SubscriptionPayment',
      entityId: payment.id,
      reason,
      before,
      after: {
        refundStatus: updated.refundStatus,
        refundReference: updated.refundReference,
        refundedAmount: updated.refundedAmount,
      },
      metadata: { reference, requested },
    });

    return res.json({ ok: true, payment: { reference, refundStatus: updated.refundStatus } });
  } catch (e: any) {
    console.error('[exec.refundPayment]', e?.message);
    return res.status(500).json({ error: 'Failed to initiate refund' });
  }
};

// ---------- REFUND VERIFY ----------
export const verifyRefund = async (req: Request, res: Response) => {
  try {
    const reference = String(req.params.ref);
    const payment = await prisma.subscriptionPayment.findUnique({ where: { reference } });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    if (payment.refundStatus !== 'REFUND_PENDING') {
      return res.status(400).json({ error: `Refund not pending (current: ${payment.refundStatus})` });
    }
    if (!FLW_SECRET_KEY || !payment.flutterwaveId) {
      return res.status(400).json({ error: 'Flutterwave verification not possible' });
    }

    const flwResp = await fetch(
      `https://api.flutterwave.com/v3/transactions/${payment.flutterwaveId}/verify`,
      { headers: { Authorization: `Bearer ${FLW_SECRET_KEY}` } },
    );
    const flwData: any = await flwResp.json().catch(() => ({}));
    const data = flwData?.data || {};
    const confirmed =
      flwResp.ok &&
      (data.status === 'refunded' ||
        data.refunded === true ||
        data.refund_status === 'completed' ||
        (data.refunded_amount && Number(data.refunded_amount) > 0));

    const before = { refundStatus: payment.refundStatus, refundedAmount: payment.refundedAmount };

    if (!confirmed) {
      await writeAudit({
        req,
        actor: actorOf(req),
        businessId: payment.businessId,
        action: 'payment.refund.verify',
        entityType: 'SubscriptionPayment',
        entityId: payment.id,
        before,
        after: { refundStatus: 'REFUND_PENDING' },
        metadata: { reference, flwHttp: flwResp.status, flwData: data },
        result: 'FAILED',
      });
      return res.status(202).json({ ok: true, confirmed: false, refundStatus: 'REFUND_PENDING' });
    }

    const refundedTotal = Number(payment.refundedAmount || 0);
    const isPartial = refundedTotal < Number(payment.amount);
    const newStatus = isPartial ? 'PARTIAL' : 'REFUNDED';

    const updated = await prisma.subscriptionPayment.update({
      where: { reference },
      data: { refundStatus: newStatus, refundedAt: new Date() },
    });

    if (!isPartial) {
      await prisma.business.update({
        where: { id: payment.businessId },
        data: { subscriptionStatus: 'EXPIRED', subscriptionEndDate: new Date() },
      });
    }

    await writeAudit({
      req,
      actor: actorOf(req),
      businessId: payment.businessId,
      action: 'payment.refund.verify',
      entityType: 'SubscriptionPayment',
      entityId: payment.id,
      before,
      after: {
        refundStatus: updated.refundStatus,
        refundedAmount: updated.refundedAmount,
        refundedAt: updated.refundedAt,
      },
      metadata: { reference, isPartial },
    });

    return res.json({ ok: true, confirmed: true, refundStatus: updated.refundStatus, partial: isPartial });
  } catch (e: any) {
    console.error('[exec.verifyRefund]', e?.message);
    return res.status(500).json({ error: 'Failed to verify refund' });
  }
};

// ---------- AUDIT LOG LIST ----------
export const listAuditLog = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, num(req.query.page, 1));
    const pageSize = Math.min(100, Math.max(1, num(req.query.pageSize, 25)));
    const action = String(req.query.action || '').trim();
    const entityType = String(req.query.entityType || '').trim();
    const entityId = String(req.query.entityId || '').trim();
    const businessId = String(req.query.businessId || '').trim();
    const actorEmail = String(req.query.actorEmail || '').trim();
    const result = String(req.query.result || '').trim();
    const from = req.query.from ? new Date(String(req.query.from)) : null;
    const to = req.query.to ? new Date(String(req.query.to)) : null;

    const where: any = {};
    if (action) where.action = { contains: action, mode: 'insensitive' };
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = entityId;
    if (businessId) where.businessId = businessId;
    if (actorEmail) where.actorEmailSnapshot = { contains: actorEmail, mode: 'insensitive' };
    if (result) where.result = result;
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = from;
      if (to) where.createdAt.lte = to;
    }

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return res.json({ items, total, page, pageSize });
  } catch (e: any) {
    console.error('[exec.listAuditLog]', e?.message);
    return res.status(500).json({ error: 'Failed to load audit log' });
  }
};