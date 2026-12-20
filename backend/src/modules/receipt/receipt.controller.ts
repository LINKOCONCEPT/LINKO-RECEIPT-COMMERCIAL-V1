import { Request, Response } from 'express';
import {
  createReceiptTransaction,
  listReceipts,
  getReceiptById,
  addPaymentToReceipt,
  softDeleteReceipt
} from './receipt.service.js';
import { assertCanWriteReceipts } from '../subscription/subscription.service.js';

export const createReceipt = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    await assertCanWriteReceipts(user.businessId);
    const receipt = await createReceiptTransaction(user.businessId, user.userId, req.body);
    res.status(201).json({ message: 'Receipt created successfully', receipt });
  } catch (error: any) {
    res.status(error.status || 500).json({ error: error.message, code: error.code });
  }
};

export const getReceipts = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const search = req.query.search ? String(req.query.search) : undefined;
    const receipts = await listReceipts(user.businessId, search);
    res.status(200).json({ receipts });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getSingleReceipt = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const receipt = await getReceiptById(user.businessId, req.params.id);
    res.status(200).json({ receipt });
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
};

export const addPayment = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    await assertCanWriteReceipts(user.businessId);
    const receipt = await addPaymentToReceipt(user.businessId, user.userId, req.params.id, req.body);
    res.status(200).json({ message: 'Payment added successfully', receipt });
  } catch (error: any) {
    res.status(error.status || 400).json({ error: error.message, code: error.code });
  }
};

export const deleteReceipt = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    await assertCanWriteReceipts(user.businessId);
    await softDeleteReceipt(user.businessId, user.userId, req.params.id);
    res.status(200).json({ message: 'Receipt deleted (evidence recorded in audit log)' });
  } catch (error: any) {
    res.status(error.status || 400).json({ error: error.message, code: error.code });
  }
};
