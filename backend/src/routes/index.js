import { Router } from 'express';
import authRoutes from './auth.routes.js';
import orderRoutes from './order.routes.js';
import riderRoutes from './rider.routes.js';
import storeRoutes from './store.routes.js';
import operationsRoutes from './operations.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/orders', orderRoutes);
router.use('/riders', riderRoutes);
router.use('/stores', storeRoutes);
router.use('/', operationsRoutes);

export default router;
