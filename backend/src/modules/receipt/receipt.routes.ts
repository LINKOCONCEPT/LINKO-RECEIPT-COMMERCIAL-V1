import { Router } from 'express';
import { requireActiveSubscription } from '../../middleware/requireActiveSubscription.middleware.js';
import {
  createReceipt,
  getReceipts,
  getSingleReceipt,
  addPayment,
  deleteReceipt
} from './receipt.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

const router = Router();

router.post('/create', requireAuth, requireActiveSubscription, createReceipt);
router.get('/', requireAuth, getReceipts);
router.post('/:id/payment', requireAuth, requireActiveSubscription, addPayment);
router.post('/:id/payment', requireAuth, addPayment);
router.delete('/:id', requireAuth, requireActiveSubscription, deleteReceipt);
router.get('/:id', requireAuth, getSingleReceipt);
export default router;
