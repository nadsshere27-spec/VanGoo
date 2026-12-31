// Collects every API route
import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import studentRoutes from './student.routes.js';
import driverRoutes from './driver.routes.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', authRoutes);
router.use('/admin', requireAuth, requireRole('admin'), adminRoutes);

router.use('/student', requireAuth, requireRole('student'), studentRoutes);
router.use('/driver', requireAuth, requireRole('driver'), driverRoutes);

export default router;
