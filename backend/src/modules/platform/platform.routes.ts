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
  getExecutiveSettings
} from './platform.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

const router = Router();

router.get('/status', getPublicStatus);
router.get('/admin/overview', requireAuth, getAdminOverview);
router.patch('/config', requireAuth, updateConfig);

router.get('/executive/overview', requireAuth, getExecutiveOverview);
router.get('/admin/subscribers', requireAuth, getAdminSubscribers);
router.get('/executive/payments', requireAuth, getExecutivePayments);
router.get('/executive/governance', requireAuth, getExecutiveGovernance);
router.get('/executive/audit', requireAuth, getExecutiveAudit);
router.get('/executive/performance', requireAuth, getExecutivePerformance);
router.get('/executive/settings', requireAuth, getExecutiveSettings);

export default router;
