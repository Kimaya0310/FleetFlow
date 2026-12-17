import { Router } from 'express';
import { getHealth, getLiveness, getReadiness, getVersion } from '../controllers/health.controller.js';

const router = Router();

router.get('/health', getHealth);
router.get('/ready', getReadiness);
router.get('/live', getLiveness);
router.get('/version', getVersion);

export default router;
