import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret';

export const hashPassword = async (password: string) => {
  return await bcrypt.hash(password, 12);
};

export const verifyPassword = async (password: string, hash: string) => {
  return await bcrypt.compare(password, hash);
};

export const generateAccessToken = (userId: string, role: string, businessId: string) => {
  return jwt.sign({ userId, role, businessId }, JWT_SECRET, { expiresIn: '8h' });
};

export const generateRefreshToken = (userId: string) => {
  return jwt.sign({ userId }, JWT_REFRESH_SECRET, { expiresIn: '30d' });
};

export const createSession = async (userId: string, deviceType: 'PHONE' | 'LAPTOP') => {
  const rawRefreshToken = generateRefreshToken(userId);
  const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');

  await prisma.session.deleteMany({
    where: { userId, deviceType }
  });

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  await prisma.session.create({
    data: {
      userId,
      deviceType,
      tokenHash,
      expiresAt
    }
  });

  return rawRefreshToken;
};
