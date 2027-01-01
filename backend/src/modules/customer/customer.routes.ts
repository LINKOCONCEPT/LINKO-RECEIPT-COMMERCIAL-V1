import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireActiveSubscription } from '../../middleware/requireActiveSubscription.middleware.js';
import {
  createCustomer,
  searchCustomers,
} from './customer.controller.js';

const router = Router();

router.get('/', requireAuth, searchCustomers);
router.post('/', requireAuth, requireActiveSubscription, createCustomer);

export default router;