// Addresses under /api/auth
import { Router } from 'express';
import { changePassword, login, logout, me } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { passwordLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/login', passwordLimiter, login);
router.get('/me', requireAuth, me);
router.post('/logout', requireAuth, logout);
router.post('/change-password', passwordLimiter, requireAuth, changePassword);

export default router;
