import { Router } from 'express';
import { storeController } from '../controllers/store.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { ROLES } from '../constants/index.js';
import { idParamSchema, storeBodySchema } from '../validators/schemas.js';

const router = Router();

router.get('/', authenticate, authorize(ROLES.ADMIN), storeController.list);
router.get('/:id', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), storeController.getById);
router.post('/', authenticate, authorize(ROLES.ADMIN), validate(storeBodySchema), storeController.create);
router.put('/:id', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), validate(storeBodySchema), storeController.update);
router.delete('/:id', authenticate, authorize(ROLES.ADMIN), validate(idParamSchema), storeController.remove);

export default router;
