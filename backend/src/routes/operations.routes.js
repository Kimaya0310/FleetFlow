import { Router } from 'express';
import { operationsController } from '../controllers/operations.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import { ROLES } from '../constants/index.js';

const router = Router();

router.use(authenticate);

router.get('/dashboard/overview', authorize(ROLES.ADMIN), operationsController.dashboardOverview);
router.get('/analytics/report', authorize(ROLES.ADMIN), operationsController.analyticsReport);
router.get('/map/live', authorize(ROLES.ADMIN), operationsController.liveMap);
router.get('/logs', authorize(ROLES.ADMIN), operationsController.systemLogs);

router.get('/notifications', operationsController.notifications);
router.post('/notifications/read-all', operationsController.markNotificationsRead);

export default router;
