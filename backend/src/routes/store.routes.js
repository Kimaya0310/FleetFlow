import { Router } from 'express';
import { storeController } from '../controllers/store.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { ROLES } from '../constants/index.js';
import { idParamSchema, storeBodySchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/', storeController.list);
router.get('/:id', validate(idParamSchema), storeController.getById);
router.post('/', validate(storeBodySchema), storeController.create);
router.put('/:id', validate(idParamSchema), validate(storeBodySchema), storeController.update);
router.delete('/:id', validate(idParamSchema), storeController.remove);

export default router;
