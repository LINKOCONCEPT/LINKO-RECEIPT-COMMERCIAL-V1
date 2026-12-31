import { Router } from 'express';
import {
  createReceipt,
  getReceipts,
  getSingleReceipt,
  addPayment,
  deleteReceipt,
} from './receipt.controller.js';
import { requireActiveSubscription } from '../../middleware/requireActiveSubscription.middleware.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

const router = Router();

router.post('/create', requireAuth, requireActiveSubscription, createReceipt);
router.get('/', requireAuth, getReceipts);
router.get('/:id', requireAuth, getSingleReceipt);
router.post('/:id/payment', requireAuth, requireActiveSubscription, addPayment);
router.delete('/:id', requireAuth, requireActiveSubscription, deleteReceipt);

export default router;