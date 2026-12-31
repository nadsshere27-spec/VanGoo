// Driver routes; requireAuth and requireRole are applied in routes/index.js.
import { Router } from 'express';
import { conversation, dashboard, listConversations, photo, profile, savePhoto, sendMessage, } from '../controllers/driver.controller.js';

import { chatLimiter } from '../middleware/rateLimit.js';

const router = Router();
router.get('/dashboard', dashboard);
router.get('/messages', listConversations);
router.get('/messages/:studentId', conversation);
router.post('/messages/:studentId', chatLimiter, sendMessage);
router.get('/profile', profile);
router.get('/photo', photo);
router.put('/photo', savePhoto);

export default router;
