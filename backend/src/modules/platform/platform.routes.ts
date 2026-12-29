import { Router } from 'express';
import {
  getPublicStatus,
  getAdminOverview,
  updateConfig,
  getExecutiveOverview,
  getAdminSubscribers,
  getExecutivePayments,
  getExecutiveGovernance,
  getExecutiveAudit,
  getExecutivePerformance,
  getExecutiveSettings,
} from './platform.controller.js';
import {
  listSubscribers,
  getSubscriberDetail,
  suspendSubscriber,
  resumeSubscriber,
  activateSubscriber,
  extendSubscriber,
  resendVerification,
  generateResetLink,
  addSupportNote,
  getReconciliation,
  refundPayment,
  verifyRefund,
  listAuditLog,
} from './platform.exec.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requirePlatformAccess, requirePlatformOwner } from '../../middleware/platform-access.middleware.js';

const router = Router();

// PUBLIC
router.get('/public/status', getPublicStatus);

// ALL /api/platform routes below require signed-in platform admin (owner or support)
router.use(requireAuth, requirePlatformAccess);

// Existing admin/executive routes (kept)
router.get('/admin/overview', getAdminOverview);
router.post('/config', updateConfig);
router.patch('/config', updateConfig);
router.get('/executive/overview', getExecutiveOverview);
router.get('/admin/subscribers', getAdminSubscribers);
router.get('/executive/payments', getExecutivePayments);
router.get('/executive/governance', getExecutiveGovernance);
router.get('/executive/audit', getExecutiveAudit);
router.get('/executive/performance', getExecutivePerformance);
router.get('/executive/settings', getExecutiveSettings);

// NEW P3.2 — Subscribers & support recovery
router.get('/executive/subscribers', listSubscribers);
router.get('/executive/subscribers/:id', getSubscriberDetail);
router.post('/executive/subscribers/:id/suspend', suspendSubscriber);
router.post('/executive/subscribers/:id/resume', resumeSubscriber);
router.post('/executive/subscribers/:id/activate', activateSubscriber);
router.post('/executive/subscribers/:id/extend', extendSubscriber);
router.post('/executive/subscribers/:id/resend-verification', resendVerification);
router.post('/executive/subscribers/:id/password-reset-link', generateResetLink);
router.post('/executive/subscribers/:id/support-notes', addSupportNote);

// NEW P3.2 — Reconciliation & refunds
router.get('/executive/reconciliation', getReconciliation);
router.post('/executive/payments/:ref/refund', requirePlatformOwner, refundPayment);
router.post('/executive/payments/:ref/refund-verify', requirePlatformOwner, verifyRefund);

// NEW P3.2 — Audit log list
router.get('/executive/audit-log', listAuditLog);

export default router;