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
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.post('/', authorize(ROLES.ADMIN), validate(createOrderSchema), orderController.create);
router.get('/', authorize(ROLES.ADMIN), validate(listOrdersQuerySchema), orderController.list);
router.patch('/:id', authorize(ROLES.ADMIN), validate(updateOrderSchema), orderController.update);
router.delete('/:id', authorize(ROLES.ADMIN), validate(idParamSchema), orderController.delete);
router.get('/:id', validate(idParamSchema), orderController.getById);
router.get('/:id/history', validate(idParamSchema), orderController.history);
router.post('/:id/accept', authorize(ROLES.ADMIN), validate(idParamSchema), orderController.accept);
router.post('/:id/cancel', authorize(ROLES.ADMIN), validate(cancelOrderSchema), orderController.cancel);
router.patch('/:id/status', authorize(ROLES.ADMIN, ROLES.RIDER), validate(updateOrderStatusSchema), orderController.updateStatus);

export default router;
