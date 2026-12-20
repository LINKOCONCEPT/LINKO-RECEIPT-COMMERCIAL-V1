import { Router } from 'express';
import { joinWaitlist } from './waitlist.controller.js';

const router = Router();

router.post('/join', joinWaitlist);

export default router;