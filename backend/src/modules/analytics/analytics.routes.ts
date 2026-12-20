import { Router } from 'express';
import { getSalesAnalytics } from './analytics.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

const router = Router();
router.get('/sales', requireAuth, getSalesAnalytics);

export default router;
