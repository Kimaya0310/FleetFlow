import { Router } from 'express';
import { operationsController } from '../controllers/operations.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import { ROLES } from '../constants/index.js';

const router = Router();

router.get('/dashboard/overview', authenticate, authorize(ROLES.ADMIN), operationsController.dashboardOverview);
router.get('/analytics/report', authenticate, authorize(ROLES.ADMIN), operationsController.analyticsReport);
router.get('/map/live', authenticate, authorize(ROLES.ADMIN), operationsController.liveMap);
router.get('/logs', authenticate, authorize(ROLES.ADMIN), operationsController.systemLogs);

router.get('/notifications', authenticate, operationsController.notifications);
router.post('/notifications/read-all', authenticate, operationsController.markNotificationsRead);

export default router;
