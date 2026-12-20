import { Router } from 'express';
import { searchCustomers } from './customer.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

const router = Router();
router.get('/', requireAuth, searchCustomers);

export default router;
