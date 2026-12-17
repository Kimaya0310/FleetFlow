import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import orderRoutes from './order.routes.js';
import riderRoutes from './rider.routes.js';
import storeRoutes from './store.routes.js';
import operationsRoutes from './operations.routes.js';

const router = Router();

router.use('/', healthRoutes);
router.use('/api/v1/auth', authRoutes);
router.use('/api/v1/orders', orderRoutes);
router.use('/api/v1/riders', riderRoutes);
router.use('/api/v1/stores', storeRoutes);
router.use('/api/v1', operationsRoutes);

export default router;
