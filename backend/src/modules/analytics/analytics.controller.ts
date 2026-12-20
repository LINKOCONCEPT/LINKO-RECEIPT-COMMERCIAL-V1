import { Request, Response } from 'express';
import { prisma } from '../../lib/prisma.js';

export const getSalesAnalytics = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const businessId = user.businessId;

    const now = new Date();
    const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const dayOfWeek = now.getUTCDay(); // 0 Sun, 1 Mon...
    const diffToMonday = (dayOfWeek + 6) % 7;
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setUTCDate(startOfToday.getUTCDate() - diffToMonday);
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const aggregateFor = async (from: Date) => {
      const agg = await prisma.receipt.aggregate({
        where: { businessId, deletedAt: null, createdAt: { gte: from } },
        _sum: { total: true, amountPaid: true },
        _count: { id: true }
      });
      return {
        totalSales: Number(agg._sum.total || 0),
        amountCollected: Number(agg._sum.amountPaid || 0),
        receiptCount: agg._count.id || 0
      };
    };

    const [today, thisWeek, thisMonth] = await Promise.all([
      aggregateFor(startOfToday),
      aggregateFor(startOfWeek),
      aggregateFor(startOfMonth)
    ]);

    const recentReceipts = await prisma.receipt.findMany({
      where: { businessId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        receiptNumber: true,
        total: true,
        amountPaid: true,
        balance: true,
        status: true,
        createdAt: true,
        customer: { select: { name: true, phone: true } }
      }
    });

    res.status(200).json({
      today,
      thisWeek,
      thisMonth,
      recentReceipts
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
