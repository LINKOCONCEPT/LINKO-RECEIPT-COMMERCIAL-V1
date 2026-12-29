import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM = process.env.RESEND_FROM || 'LINKO Receipt <noreply@linkoreceipt.com.ng>';
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://linkoreceipt.com.ng';

function makeResetToken(userId: string) {
  return jwt.sign({ userId, purpose: 'password-reset' }, JWT_SECRET, { expiresIn: '1h' });
}

router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(200).json({ ok: true });

    const token = makeResetToken(user.id);
    const resetUrl = `${FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;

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
          html: `<p>Hello ${user.name || ''},</p><p>Use the link below to reset your password. It expires in 1 hour.</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, ignore this email.</p>`,
        }),
      });
      if (!resp.ok) {
        const detail = await resp.text().catch(() => '');
        console.error('[forgot-password] Resend failed', resp.status, detail.slice(0, 300));
      }
    } else {
      console.warn('[forgot-password] RESEND_API_KEY missing; reset link:', resetUrl);
    }

    return res.status(200).json({ ok: true });
  } catch (error: any) {
    console.error('[forgot-password] error', error?.message);
    return res.status(500).json({ error: 'Failed to send reset email' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const token = String(req.body?.token || '');
    const password = String(req.body?.password || '');

    if (!token || password.length < 8) {
      return res.status(400).json({ error: 'Valid token and 8+ character password required' });
    }

    let payload: any;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    if (payload.purpose !== 'password-reset' || !payload.userId) {
      return res.status(400).json({ error: 'Invalid reset token' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.update({
      where: { id: payload.userId },
      data: { passwordHash, isActive: true }
    });

    return res.status(200).json({ ok: true, email: user.email });
  } catch (error: any) {
    console.error('[reset-password] error', error?.message);
    return res.status(500).json({ error: 'Failed to reset password' });
  }
});

export default router;
