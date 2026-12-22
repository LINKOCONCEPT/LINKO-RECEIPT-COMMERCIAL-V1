import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { hashPassword, verifyPassword, generateAccessToken, createSession } from './auth.service.js';
import { getOrCreatePlatformConfig } from './subscription/subscription.service.js';

const registerSchema = z.object({
  businessName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().min(10),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
  deviceType: z.enum(['PHONE', 'LAPTOP']),
});

export const register = async (req: Request, res: Response) => {
  try {
    const data = registerSchema.parse(req.body);
    const config = await getOrCreatePlatformConfig();
    if (!config.isRegistrationOpen) {
      return res.status(403).json({ error: 'Registration is currently closed. Please join the waitlist.', waitlistAvailable: true });
    }
    const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) return res.status(400).json({ error: 'Email already exists' });
    const normalizedPhone = data.phone.replace(/[\s-]/g, '');
    const existingPhoneBusiness = await prisma.business.findFirst({ where: { phone: normalizedPhone } });
    if (existingPhoneBusiness) {
      return res.status(400).json({ error: 'This phone number has already used a free trial or is registered. No second free trial allowed.' });
    }
    const existingName = await prisma.business.findFirst({ where: { name: { equals: data.businessName, mode: 'insensitive' } } });
    if (existingName) {
      return res.status(400).json({ error: 'A business with this name already exists. Please sign in or contact support.' });
    }
    const passwordHash = await hashPassword(data.password);
    const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const business = await prisma.business.create({
      data: {
        name: data.businessName,
        phone: normalizedPhone,
        trialEndsAt,
        subscriptionEndDate: trialEndsAt,
        subscriptionStatus: 'ACTIVE',
        users: {
          create: {
            email: data.email,
            passwordHash,
            role: 'OWNER',
            hasUsedTrial: true
          }
        }
      },
      include: { users: true }
    });
    const user = business.users[0];
    await prisma.auditLog.create({
      data: {
        businessId: business.id,
        actorId: user.id,
        action: 'auth.register_trial_started',
        entityType: 'Business',
        entityId: business.id
      }
    });
    res.status(201).json({ message: 'Account created successfully. 7-day free trial started.', userId: user.id, businessId: business.id, trialEndsAt });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues });
    res.status(500).json({ error: error.message });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const isValid = await verifyPassword(data.password, user.passwordHash);
    if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });
    const accessToken = generateAccessToken(user.id, user.role, user.businessId);
    const refreshToken = await createSession(user.id, data.deviceType);
    res.status(200).json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, role: user.role, businessId: user.businessId }
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues });
    res.status(500).json({ error: error.message });
  }
};

export const deleteAccount = async (req: any, res: Response) => {
  try {
    const user = req.user;
    if (!user?.businessId) return res.status(400).json({ error: 'No business' });
    if (user.role !== 'OWNER') return res.status(403).json({ error: 'Only account owner can delete' });

    const { password, confirm } = req.body || {};
    if (confirm !== 'DELETE') {
      return res.status(400).json({ error: 'Please type DELETE (all caps) to confirm account deletion.' });
    }
    if (!password) {
      return res.status(400).json({ error: 'Password is required to delete account.' });
    }

    const dbUser = await prisma.user.findUnique({ where: { id: user.userId } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });
    const ok = await verifyPassword(password, dbUser.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Incorrect password.' });

    await prisma.business.delete({ where: { id: user.businessId } });
    res.status(200).json({ message: 'Account deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
