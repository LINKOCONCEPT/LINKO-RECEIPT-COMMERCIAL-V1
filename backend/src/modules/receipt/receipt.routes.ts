import { Router } from 'express';
import {
  createReceipt,
  getReceipts,
  getSingleReceipt,
  addPayment,
  deleteReceipt
} from './receipt.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

const router = Router();

router.post('/create', requireAuth, createReceipt);
router.get('/', requireAuth, getReceipts);
router.get('/:id', requireAuth, getSingleReceipt);
router.post('/:id/payment', requireAuth, addPayment);
router.delete('/:id', requireAuth, deleteReceipt);

export default router;
