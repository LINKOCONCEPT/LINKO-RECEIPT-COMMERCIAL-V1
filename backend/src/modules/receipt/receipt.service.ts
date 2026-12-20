import { prisma } from '../../lib/prisma.js';
import { normalizePhoneNumber } from '../../lib/phone.js';

const VALID_PAYMENT_METHODS = ['CASH', 'BANK_TRANSFER', 'CARD', 'POS', 'PAY_LATER'];
const TX_OPTS = { timeout: 30000, maxWait: 15000 };

export const createReceiptTransaction = async (businessId: string, userId: string, data: any) => {
  if (data.idempotencyKey) {
    const existing = await prisma.receipt.findFirst({
      where: { businessId, idempotencyKey: data.idempotencyKey },
      include: { items: true, customer: true, transactions: true }
    });
    if (existing) return existing;
  }

  await prisma.$queryRaw`SELECT 1`.catch(() => {});

  return await prisma.$transaction(async (tx) => {
    const business = await tx.business.findUnique({ where: { id: businessId } });
    if (!business) throw new Error('Business not found');

    const updatedBusiness = await tx.business.update({
      where: { id: businessId },
      data: { receiptCounter: { increment: 1 } }
    });

    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
    const counterPart = updatedBusiness.receiptCounter.toString().padStart(4, '0');
    const receiptNumber = `${business.receiptPrefix}-${datePart}-${counterPart}`;

    let customerId: string | null = null;
    if (data.customerName || data.customerPhone) {
      const normalizedPhone = normalizePhoneNumber(data.customerPhone);
      const normalizedName = data.customerName ? String(data.customerName).trim() : '';
      const isWalkIn =
        normalizedName.toLowerCase() === 'walk-in' ||
        normalizedName.toLowerCase() === 'walk-in customer';

      if (normalizedPhone) {
        const existingCustomer = await tx.customer.findFirst({
          where: { businessId, phone: normalizedPhone }
        });
        if (existingCustomer) {
          customerId = existingCustomer.id;
          if (data.customerAddress && !existingCustomer.address) {
            await tx.customer.update({
              where: { id: existingCustomer.id },
              data: { address: data.customerAddress }
            });
          }
        } else {
          const newCustomer = await tx.customer.create({
            data: {
              businessId,
              name: normalizedName || 'Walk-in customer',
              phone: normalizedPhone,
              address: data.customerAddress || null
            }
          });
          customerId = newCustomer.id;
        }
      } else if (normalizedName && !isWalkIn) {
        const existingByName = await tx.customer.findFirst({
          where: { businessId, name: { equals: normalizedName, mode: 'insensitive' }, phone: null }
        });
        if (existingByName) {
          customerId = existingByName.id;
          if (data.customerAddress && !existingByName.address) {
            await tx.customer.update({
              where: { id: existingByName.id },
              data: { address: data.customerAddress }
            });
          }
        } else {
          const newCustomer = await tx.customer.create({
            data: { businessId, name: normalizedName, phone: null, address: data.customerAddress || null }
          });
          customerId = newCustomer.id;
        }
      }
    }

    const subtotal = data.items.reduce(
  (sum: number, item: any) => sum + item.quantity * item.unitPrice, 0
);
const discountAmt = data.discount || 0;
const taxable = Math.max(0, subtotal - (data.discount || 0));
const vatPct = Number(business.vatPercentage || 0);
const tax = Math.round(taxable * vatPct) / 100;
const total = taxable + tax;
    const amountPaid = data.amountPaid || 0;
    const balance = total - amountPaid;

    let status = 'UNPAID';
    if (amountPaid >= total) status = 'PAID';
    else if (amountPaid > 0) status = 'PARTIAL';

    const paymentMethod = VALID_PAYMENT_METHODS.includes(data.paymentMethod)
      ? data.paymentMethod
      : 'CASH';

    const receipt = await tx.receipt.create({
      data: {
        receiptNumber,
        idempotencyKey: data.idempotencyKey || null,
        businessId,
        customerId,
        category: data.category || 'Products',
        currency: data.currency || business.defaultCurrency,
       subtotal,
discount: data.discount || 0,
tax,
total,
        amountPaid,
        balance,
        status: status as any,
        balanceDueDate: data.balanceDueDate ? new Date(data.balanceDueDate) : null,
        notes: data.notes || null,
        issuedById: userId,
        items: {
          create: data.items.map((item: any) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.quantity * item.unitPrice
          }))
        }
      },
      include: { items: true, customer: true, transactions: true }
    });

    if (amountPaid > 0) {
      await tx.paymentTransaction.create({
        data: { receiptId: receipt.id, amount: amountPaid, method: paymentMethod as any }
      });
    }

    await tx.auditLog.create({
      data: {
        businessId,
        actorId: userId,
        action: 'receipt.create',
        entityType: 'Receipt',
        entityId: receipt.id
      }
    });

    return receipt;
  }, TX_OPTS);
};

export const listReceipts = async (businessId: string, search?: string) => {
  const where: any = { businessId, deletedAt: null };
  if (search) {
    where.OR = [
      { receiptNumber: { contains: search, mode: 'insensitive' } },
      { customer: { name: { contains: search, mode: 'insensitive' } } },
      { customer: { phone: { contains: search } } }
    ];
  }
  return await prisma.receipt.findMany({
    where,
    include: { customer: true, items: true, transactions: true },
    orderBy: { createdAt: 'desc' }
  });
};

export const getReceiptById = async (businessId: string, receiptId: string) => {
  const receipt = await prisma.receipt.findFirst({
    where: { id: receiptId, businessId, deletedAt: null },
    include: {
      customer: true,
      items: true,
      transactions: { orderBy: { createdAt: 'desc' } }
    }
  });
  if (!receipt) throw new Error('Receipt not found');
  return receipt;
};

export const addPaymentToReceipt = async (
  businessId: string,
  userId: string,
  receiptId: string,
  data: any
) => {
  const amount = Number(data.amount);
  if (!amount || amount <= 0) throw new Error('Invalid payment amount');
  if (!VALID_PAYMENT_METHODS.includes(data.method)) throw new Error('Invalid payment method');

  await prisma.$queryRaw`SELECT 1`.catch(() => {});

  return await prisma.$transaction(async (tx) => {
    const receipt = await tx.receipt.findFirst({
      where: { id: receiptId, businessId, deletedAt: null }
    });
    if (!receipt) throw new Error('Receipt not found');

    const newAmountPaid = Number(receipt.amountPaid) + amount;
    const total = Number(receipt.total);
    const newBalance = Math.max(0, total - newAmountPaid);
    const newStatus = newBalance <= 0 ? 'PAID' : 'PARTIAL';

    await tx.paymentTransaction.create({
      data: {
        receiptId,
        amount,
        method: data.method,
        reference: data.reference || null,
        notes: data.notes || null
      }
    });

    const updated = await tx.receipt.update({
      where: { id: receiptId },
      data: { amountPaid: newAmountPaid, balance: newBalance, status: newStatus as any },
      include: { customer: true, items: true, transactions: { orderBy: { createdAt: 'desc' } } }
    });

    await tx.auditLog.create({
      data: {
        businessId,
        actorId: userId,
        action: 'receipt.payment_added',
        entityType: 'Receipt',
        entityId: receiptId
      }
    });

    return updated;
  }, TX_OPTS);
};

export const softDeleteReceipt = async (businessId: string, userId: string, receiptId: string) => {
  return await prisma.$transaction(async (tx) => {
    const receipt = await tx.receipt.findFirst({
      where: { id: receiptId, businessId, deletedAt: null }
    });
    if (!receipt) throw new Error('Receipt not found');

    const deleted = await tx.receipt.update({
      where: { id: receiptId },
      data: { deletedAt: new Date() }
    });

    await tx.auditLog.create({
      data: {
        businessId,
        actorId: userId,
        action: 'receipt.delete',
        entityType: 'Receipt',
        entityId: receiptId
      }
    });

    return deleted;
  }, TX_OPTS);
};