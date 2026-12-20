import { Router } from 'express';
import { getStatus, initCheckout, flutterwaveWebhook, devActivate, verifyPayment, listMyPayments } from './subscription.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

const router = Router();

router.get('/status', requireAuth, getStatus);
router.post('/checkout', requireAuth, initCheckout);
router.post('/verify', requireAuth, verifyPayment);
router.get('/payments', requireAuth, listMyPayments);
router.post('/webhook', flutterwaveWebhook);
router.post('/dev-activate', devActivate);

export default router;