import { Router } from 'express';
import { orderController } from '../controllers/order.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { ROLES } from '../constants/index.js';
import {
  createOrderSchema,
  idParamSchema,
  cancelOrderSchema,
  updateOrderStatusSchema,
  updateOrderSchema,
  listOrdersQuerySchema,
  restoreOrderSchema,
} from '../validators/schemas.js';

const router = Router();

router.post('/', authenticate, authorize(ROLES.ADMIN), validate(createOrderSchema), orderController.create);
router.get('/', authenticate, authorize(ROLES.ADMIN), validate(listOrdersQuerySchema), orderController.list);
router.patch('/:id', authenticate, authorize(ROLES.ADMIN), validate(updateOrderSchema), orderController.update);
router.delete('/:id', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), orderController.delete);
router.patch('/:id/restore', authenticate, authorize(ROLES.ADMIN), validate(restoreOrderSchema), orderController.restore);
router.get('/:id', authenticate, validate(idParamSchema), orderController.getById);
router.get('/:id/history', authenticate, validate(idParamSchema), orderController.history);
router.post('/:id/accept', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), orderController.accept);
router.post('/:id/assign', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), orderController.assign);
router.post('/:id/reassign', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), orderController.reassign);
router.get('/:id/assignment', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), orderController.assignment);
router.patch('/:id/cancel', authenticate, authorize(ROLES.ADMIN), validate(cancelOrderSchema), orderController.cancel);
router.patch('/:id/status', authenticate, authorize(ROLES.ADMIN, ROLES.RIDER), validate(updateOrderStatusSchema), orderController.updateStatus);

export default router;
