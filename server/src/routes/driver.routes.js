// Driver routes; requireAuth and requireRole are applied in routes/index.js.
import { Router } from 'express';
import { conversation, dashboard, listConversations, photo, profile, savePhoto, sendMessage, updatePickup } from '../controllers/driver.controller.js';

const router = Router();
router.get('/dashboard', dashboard);
router.patch('/pickups/:instanceId/:studentId', updatePickup);
router.get('/messages', listConversations);
router.get('/messages/:studentId', conversation);
router.post('/messages/:studentId', sendMessage);
router.get('/profile', profile);
router.get('/photo', photo);
router.put('/photo', savePhoto);

export default router;
