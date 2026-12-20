import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';

const updateSettingsSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().min(10).optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  cacNumber: z.string().optional(),
  logoUrl: z.string().optional(),
  defaultCurrency: z.string().optional(),
  dateFormat: z.string().optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  accountName: z.string().optional(),
  showBankDetails: z.boolean().optional(),
  receiptPrefix: z.string().optional(),
  vatPercentage: z.number().min(0).max(100).optional(),
  paperSize: z.enum(['58mm', '80mm', 'A4']).optional(),
  footerMessage: z.string().optional(),
  signatureText: z.string().optional(),
  businessCategory: z.string().optional(),
});

export const getSettings = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const business = await prisma.business.findUnique({ where: { id: user.businessId } });
    if (!business) return res.status(404).json({ error: 'Business not found' });
    res.status(200).json({ settings: business });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateSettings = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const data = updateSettingsSchema.parse(req.body);

    const updated = await prisma.business.update({
      where: { id: user.businessId },
      data
    });

    await prisma.auditLog.create({
      data: {
        businessId: user.businessId,
        actorId: user.userId,
        action: 'settings.update',
        entityType: 'Business',
        entityId: user.businessId
      }
    });

    res.status(200).json({ message: 'Settings updated successfully', settings: updated });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues });
    res.status(500).json({ error: error.message });
  }
};
