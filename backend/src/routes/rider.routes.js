import { Router } from 'express';
import { riderController } from '../controllers/rider.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { ROLES } from '../constants/index.js';
import {
  createRiderSchema,
  idParamSchema,
  listRidersQuerySchema,
  riderOrdersQuerySchema,
  updateRiderLocationSchema,
  updateRiderSchema,
  updateRiderStatusSchema,
} from '../validators/schemas.js';

const router = Router();

router.post('/', authenticate, authorize(ROLES.ADMIN), validate(createRiderSchema), riderController.create);
router.get('/', authenticate, authorize(ROLES.ADMIN), validate(listRidersQuerySchema), riderController.list);
router.patch('/:id/activate', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), riderController.activate);
router.patch('/:id/deactivate', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), riderController.deactivate);
router.get('/:id/dashboard', authenticate, authorize(ROLES.ADMIN, ROLES.RIDER), validate(idParamSchema), riderController.dashboard);
router.get('/:id/orders', authenticate, authorize(ROLES.ADMIN, ROLES.RIDER), validate(riderOrdersQuerySchema), riderController.getOrders);
router.patch('/:id/location', authenticate, authorize(ROLES.ADMIN, ROLES.RIDER), validate(updateRiderLocationSchema), riderController.updateLocation);
router.patch('/:id/status', authenticate, authorize(ROLES.ADMIN, ROLES.RIDER), validate(updateRiderStatusSchema), riderController.updateStatus);
router.patch('/:id', authenticate, authorize(ROLES.ADMIN, ROLES.RIDER), validate(updateRiderSchema), riderController.update);
router.get('/:id', authenticate, authorize(ROLES.ADMIN, ROLES.RIDER), validate(idParamSchema), riderController.getById);
router.delete('/:id', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), riderController.remove);

export default router;
