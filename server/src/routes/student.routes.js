// Addresses under /api/student
import { Router } from 'express';
import { changeDay, confirmPickup, join, profile, sendMessage, trips } from '../controllers/student.controller.js';

import { askAdmin } from '../controllers/request.controller.js';

const router = Router();
router.get('/profile', profile);
router.get('/trips', trips);
router.post('/trips/:id/join', join);
router.post('/days', changeDay);
router.post('/confirm', confirmPickup);
router.post('/requests', askAdmin);
router.post('/messages', sendMessage);

export default router;
