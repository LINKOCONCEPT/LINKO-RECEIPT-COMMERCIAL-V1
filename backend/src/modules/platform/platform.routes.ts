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
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requirePlatformAccess } from '../../middleware/platform-access.middleware.js';

const router = Router();

// PUBLIC
router.get('/public/status', getPublicStatus);
router.get('/status', getPublicStatus);

// PROTECTED — signed-in platform admin (OWNER or SUPPORT)
router.use(requireAuth, requirePlatformAccess);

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

export default router;