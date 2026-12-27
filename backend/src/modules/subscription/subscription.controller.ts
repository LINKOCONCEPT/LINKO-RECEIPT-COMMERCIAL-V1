import { Request, Response } from 'express';
import crypto from 'crypto';
import { prisma } from '../../lib/prisma.js';
import { getOrCreatePlatformConfig, getSubscriptionState } from './subscription.service.js';

const FLW_SECRET_KEY = process.env.FLW_SECRET_KEY || '';
const FLW_WEBHOOK_HASH = process.env.FLW_WEBHOOK_HASH || '';
const FLW_REDIRECT_URL = process.env.FLW_REDIRECT_URL || 'http://localhost:3000/settings/subscription';

export const getStatus = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const state = await getSubscriptionState(user.businessId);
    const config = await getOrCreatePlatformConfig();
    res.status(200).json({ subscription: state, monthlyPriceNgn: Number(config.monthlyPriceNgn) });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const initCheckout = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const config = await getOrCreatePlatformConfig();
    const business = await prisma.business.findUnique({ where: { id: user.businessId } });
    if (!business) return res.status(404).json({ error: 'Business not found' });

    const amount = Number(config.monthlyPriceNgn);
    const reference = `LINKO-SUB-${business.id.slice(0, 8)}-${Date.now()}`;

    await prisma.subscriptionPayment.create({
      data: {
        businessId: business.id,
        amount,
        currency: 'NGN',
        reference,
        status: 'PENDING',
        plan: 'MONTHLY'
      }
    });

    // If Flutterwave key is not yet configured, return a safe test reference
    if (!FLW_SECRET_KEY) {
      return res.status(200).json({
        message: 'Flutterwave key not configured yet. Payment record created in PENDING state.',
        reference,
        amount,
        checkoutUrl: null
      });
    }

    const flwRes = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${FLW_SECRET_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        tx_ref: reference,
        amount,
        currency: 'NGN',
        redirect_url: FLW_REDIRECT_URL,
        customer: {
          email: user.email || business.email || 'owner@linkoreceipt.com',
          name: business.name,
          phonenumber: business.phone
        },
        customizations: {
          title: 'LINKO RECEIPT Monthly Subscription',
          description: '30 days access — Built to last'
        }
      })
    });

    const flwData: any = await flwRes.json();
    if (!flwRes.ok || flwData.status !== 'success') {
      return res.status(502).json({ error: 'Flutterwave checkout initialization failed', details: flwData });
    }

    res.status(200).json({
      message: 'Checkout initialized',
      reference,
      amount,
      checkoutUrl: flwData.data?.link
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Zero-Trust Verified Webhook
export const flutterwaveWebhook = async (req: Request, res: Response) => {
  try {
    console.log('[WH HIT]', {
      hasSig: !!req.headers['verif-hash'],
      txId: req.body?.data?.id,
      txRef: req.body?.data?.tx_ref,
      event: req.body?.event ?? req.body?.['event.type'] ?? null,
    });

    const signature = req.headers['verif-hash'];
    if (!FLW_WEBHOOK_HASH || !signature || signature !== FLW_WEBHOOK_HASH) {
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    const payload: any = req.body;
    const txId = payload?.data?.id;
    const txRef = payload?.data?.tx_ref;

    if (!txId || !txRef) {
      console.log('[WH 400] missing details', {
        txId: payload?.data?.id,
        txRef: payload?.data?.tx_ref,
      });
      return res.status(400).json({ error: 'Missing transaction details' });
    }

    // Verify directly with Flutterwave API (Zero-Trust)
    const verifyRes = await fetch(
      `https://api.flutterwave.com/v3/transactions/${txId}/verify`,
      { headers: { Authorization: `Bearer ${FLW_SECRET_KEY}` } }
    );
    const verifyData: any = await verifyRes.json();

    if (!verifyRes.ok || verifyData.status !== 'success' || verifyData.data?.status !== 'successful') {
      console.log('[WH 400] verify failed', {
        verifyHttpStatus: verifyRes.status,
        flwStatus: verifyData?.status,
        flwDataStatus: verifyData?.data?.status,
      });
      return res.status(400).json({ error: 'Payment verification failed' });
    }

    const verified = verifyData.data;
    const payment = await prisma.subscriptionPayment.findUnique({
      where: { reference: txRef },
    });
    if (!payment) {
      return res.status(404).json({ error: 'Unknown subscription reference' });
    }

    if (
      Number(verified.amount) < Number(payment.amount) ||
      verified.currency !== payment.currency ||
      verified.tx_ref !== payment.reference
    ) {
      console.log('[WH 400] mismatch', {
        verifiedAmount: verified.amount,
        verifiedCurrency: verified.currency,
        expectedAmount: payment.amount,
        expectedCurrency: payment.currency,
      });
      return res.status(400).json({ error: 'Amount/currency/reference mismatch' });
    }

    // Idempotency: already processed?
    if (payment.status === 'SUCCESSFUL') {
      return res.status(200).json({ message: 'Already processed' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.subscriptionPayment.update({
        where: { reference: txRef },
        data: {
          status: 'SUCCESSFUL',
          flutterwaveId: String(verified.id),
          paidAt: new Date(),
        },
      });

      const business = await tx.business.findUnique({
        where: { id: payment.businessId },
      });

      if (business) {
        const now = new Date();
        const currentEnd = business.subscriptionEndDate
          ? new Date(business.subscriptionEndDate)
          : null;
        const base = currentEnd && currentEnd > now ? currentEnd : now;
        const newEnd = new Date(base);

        if (payment.plan === 'YEARLY') {
          newEnd.setFullYear(newEnd.getFullYear() + 1);
        } else {
          newEnd.setMonth(newEnd.getMonth() + 1);
        }

        await tx.business.update({
          where: { id: business.id },
          data: {
            subscriptionStatus: 'ACTIVE',
            subscriptionEndDate: newEnd,
            gracePeriodEndsAt: null,
          },
        });

        await tx.auditLog.create({
          data: {
            businessId: business.id,
            action: 'subscription.payment.success',
            entityType: 'SubscriptionPayment',
            entityId: payment.id,
          },
        });
      }
    });

    res.status(200).json({ message: 'Webhook verified and subscription activated' });
  } catch (error: any) {
    console.error('[WH 500]', {
      message: error?.message,
      code: error?.code,
    });
    res.status(500).json({ error: error.message });
  }
};

// Safe dev-only activation for testing before public webhook tunnel
export const devActivate = async (req: Request, res: Response) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ error: 'Not available in production' });
    }
    const secret = req.headers['x-dev-secret'];
    if (secret !== process.env.JWT_SECRET) {
      return res.status(401).json({ error: 'Invalid dev secret' });
    }
    const { reference } = req.body;
    const payment = await prisma.subscriptionPayment.findUnique({ where: { reference } });
    if (!payment) return res.status(404).json({ error: 'Reference not found' });

    await prisma.$transaction(async (tx) => {
      await tx.subscriptionPayment.update({
        where: { reference },
        data: { status: 'SUCCESSFUL', paidAt: new Date() }
      });
      const business = await tx.business.findUnique({ where: { id: payment.businessId } });
      const now = new Date();
      const baseDate =
        business?.subscriptionEndDate && business.subscriptionEndDate > now
          ? business.subscriptionEndDate
          : now;
      const newEnd = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      await tx.business.update({
        where: { id: payment.businessId },
        data: { subscriptionStatus: 'ACTIVE', subscriptionEndDate: newEnd }
      });
    });

    res.status(200).json({ message: 'Subscription activated (dev mode)' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// ===== Manual Verify for redirected users =====
export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { reference } = req.body;
    if (!reference) return res.status(400).json({ error: "reference required" });

    const payment = await prisma.subscriptionPayment.findUnique({ where: { reference } });
    if (!payment) return res.status(404).json({ error: "Payment not found" });
    if (payment.businessId !== user.businessId) return res.status(403).json({ error: "Not your payment" });

    if (payment.status === "SUCCESSFUL") {
      return res.status(200).json({ status: "PAID", message: "Payment already confirmed" });
    }

    if (!FLW_SECRET_KEY) {
      return res.status(200).json({ status: payment.status, message: "Flutterwave not configured" });
    }

    const verifyRes = await fetch(
      `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${FLW_SECRET_KEY}` } }
    );
    const verifyData: any = await verifyRes.json();

    if (verifyData.status !== "success" || verifyData.data?.status !== "successful") {
      return res.status(200).json({ status: "PENDING", message: "Waiting for Flutterwave confirmation…" });
    }

    const verified = verifyData.data;
    if (Number(verified.amount) < Number(payment.amount) || verified.currency !== payment.currency) {
      return res.status(400).json({ error: "Amount/currency mismatch" });
    }

    await prisma.$transaction(async (tx) => {
      await tx.subscriptionPayment.update({
        where: { reference },
        data: { status: "SUCCESSFUL", flutterwaveId: String(verified.id), paidAt: new Date() }
      });
      const business = await tx.business.findUnique({ where: { id: payment.businessId } });
      const now = new Date();
      const baseDate = business?.subscriptionEndDate && business.subscriptionEndDate > now
        ? business.subscriptionEndDate
        : now;
      const newEnd = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      await tx.business.update({
        where: { id: payment.businessId },
        data: { subscriptionStatus: "ACTIVE", subscriptionEndDate: newEnd, gracePeriodsEndAt: null } as any
      });
    });

    return res.status(200).json({ status: "PAID", message: "Payment verified and subscription activated" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// ===== My Subscription Payments (user sees own PENDING / PAID / FAILED) =====
export const listMyPayments = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const payments = await prisma.subscriptionPayment.findMany({
      where: { businessId: user.businessId },
      orderBy: { createdAt: "desc" },
      take: 20
    });
    res.status(200).json({
      payments: payments.map((p) => ({
        id: p.id,
        reference: p.reference,
        amountNgn: Number(p.amount),
        status: p.status,
        plan: p.plan,
        paidAt: p.paidAt,
        createdAt: p.createdAt
      }))
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
