import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { writeAudit } from '../lib/audit-log.js';
const router = Router();

const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM = process.env.RESEND_FROM || 'LINKO Receipt <noreply@linkoreceipt.com.ng>';
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://linkoreceipt.com.ng';
const JWT_SECRET = process.env.JWT_SECRET || '';

function sha256(raw: string) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(200).json({ ok: true });

    const raw = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(raw);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    const resetUrl = `${FRONTEND_URL}/reset-password?token=${raw}`;

    if (RESEND_API_KEY) {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: RESEND_FROM,
          to: [user.email],
          subject: 'Reset your LINKO Receipt password',
          html: `<p>Hello ${user.name || ''},</p><p>Use the link below to reset your password. It expires in 15 minutes.</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, ignore this email.</p>`,
        }),
      });
      if (!resp.ok) {
        const detail = await resp.text().catch(() => '');
        console.error('[forgot-password] Resend failed', resp.status, detail.slice(0, 200));
      }
    } else {
      console.warn('[forgot-password] RESEND_API_KEY missing; reset link:', resetUrl);
    }

    await writeAudit({
      req,
      actor: { id: null, email: user.email },
      businessId: user.businessId,
      action: 'auth.forgot_password_requested',
      entityType: 'User',
      entityId: user.id,
    });

    return res.status(200).json({ ok: true });
  } catch (error: any) {
    console.error('[forgot-password] error', error?.message);
    return res.status(500).json({ error: 'Failed to send reset email' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const rawToken = String(req.body?.token || '');
    const password = String(req.body?.password || '');
    if (!rawToken || password.length < 8) {
      return res.status(400).json({ error: 'Valid token and 8+ character password required' });
    }

    const tokenHash = sha256(rawToken);
    const tokenRow = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!tokenRow || tokenRow.usedAt || tokenRow.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date();

    const user = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const u = await tx.user.update({
        where: { id: tokenRow.userId },
        data: { passwordHash, isActive: true },
      });
      await tx.passwordResetToken.update({
        where: { id: tokenRow.id },
        data: { usedAt: now },
      });
      return u;
    });

    await writeAudit({
      req,
      actor: { id: user.id, email: user.email },
      businessId: user.businessId,
      action: 'auth.password_reset_success',
      entityType: 'User',
      entityId: user.id,
    });

    return res.status(200).json({ ok: true, email: user.email });
  } catch (error: any) {
    console.error('[reset-password] error', error?.message);
    return res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Verify email link (used by support "resend verification email")
router.get('/verify-email', async (req, res) => {
  try {
    const token = String(req.query.token || '');
    if (!token) return res.status(400).json({ error: 'Missing token' });

    let payload: any;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }
    if (payload.purpose !== 'email-verify' || !payload.userId) {
      return res.status(400).json({ error: 'Invalid token' });
    }

    const user = await prisma.user.update({
      where: { id: payload.userId },
      data: { emailVerified: true, emailVerifiedAt: new Date() },
    });

    await writeAudit({
      req,
      actor: { id: user.id, email: user.email },
      businessId: user.businessId,
      action: 'auth.email_verified',
      entityType: 'User',
      entityId: user.id,
    });

    return res.status(200).json({ ok: true, email: user.email });
  } catch (error: any) {
    console.error('[verify-email] error', error?.message);
    return res.status(500).json({ error: 'Failed to verify email' });
  }
});

export default router;