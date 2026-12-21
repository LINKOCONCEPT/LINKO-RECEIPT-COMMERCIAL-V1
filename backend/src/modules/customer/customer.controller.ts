import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { normalizePhoneNumber } from '../../lib/phone.js';

const customerSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
  address: z.string().optional()
});

export const createCustomer = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const data = customerSchema.parse(req.body);
    const normalizedPhone = normalizePhoneNumber(data.phone);
    const normalizedName = data.name.trim();

    let customer = null;
    if (normalizedPhone) {
      customer = await prisma.customer.findFirst({
        where: { businessId: user.businessId, phone: normalizedPhone }
      });
    } else {
      customer = await prisma.customer.findFirst({
        where: {
          businessId: user.businessId,
          name: { equals: normalizedName, mode: 'insensitive' },
          phone: null
        }
      });
    }

    if (customer) {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          name: normalizedName || customer.name,
          phone: normalizedPhone ?? customer.phone,
          address: data.address?.trim() || customer.address
        }
      });
    } else {
      customer = await prisma.customer.create({
        data: {
          businessId: user.businessId,
          name: normalizedName,
          phone: normalizedPhone,
          address: data.address?.trim() || null
        }
      });
    }

    res.status(201).json({ customer });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues });
    res.status(500).json({ error: error.message });
  }
};

export const searchCustomers = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const search = req.query.search ? String(req.query.search) : '';

    const where: any = { businessId: user.businessId };
    if (search) {
      const normalizedSearch = normalizePhoneNumber(search) || search;
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { phone: { contains: normalizedSearch } }
      ];
    }

    const customers = await prisma.customer.findMany({
      where,
      include: {
        receipts: {
          where: { deletedAt: null },
          select: { id: true, total: true, balance: true, status: true, createdAt: true }
        }
      },
      orderBy: { updatedAt: 'desc' },
      take: 50
    });

    const merged = new Map<string, any>();

    for (const c of customers) {
      const normalizedPhone = normalizePhoneNumber(c.phone) || '';
      const key = normalizedPhone
        ? `${normalizedPhone}`
        : `${(c.name || '').trim().toLowerCase()}`;

      const debt = c.receipts.reduce(
        (sum, r) => sum + (r.status !== 'PAID' ? Number(r.balance) : 0),
        0
      );
      const lastPurchase =
        c.receipts.length > 0
          ? c.receipts.reduce((latest, r) => (r.createdAt > latest ? r.createdAt : latest), c.receipts[0].createdAt)
          : null;

      const existing = merged.get(key);
      if (!existing) {
        merged.set(key, {
          id: c.id,
          name: c.name,
          phone: normalizedPhone || c.phone || '',
          address: c.address || undefined,
          lastPurchase,
          outstandingDebt: debt,
          receiptCount: c.receipts.length
        });
      } else {
        existing.outstandingDebt += debt;
        existing.receiptCount += c.receipts.length;
        if (lastPurchase && (!existing.lastPurchase || lastPurchase > existing.lastPurchase)) {
          existing.lastPurchase = lastPurchase;
        }
        if (!existing.address && c.address) existing.address = c.address;
      }
    }

    res.status(200).json({ customers: Array.from(merged.values()) });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
