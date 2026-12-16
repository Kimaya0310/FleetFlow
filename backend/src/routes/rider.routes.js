import { Router } from 'express';
import { riderController } from '../controllers/rider.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { ROLES } from '../constants/index.js';
import { idParamSchema, updateRiderLocationSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize(ROLES.ADMIN), riderController.list);
router.get('/:id', authorize(ROLES.ADMIN, ROLES.RIDER), validate(idParamSchema), riderController.getById);
router.patch('/:id/location', authorize(ROLES.ADMIN, ROLES.RIDER), validate(updateRiderLocationSchema), riderController.updateLocation);
router.get('/:id/orders', authorize(ROLES.ADMIN, ROLES.RIDER), validate(idParamSchema), riderController.getOrders);

export default router;
