// Addresses under /api/student
import { Router } from 'express';
import { changeDay, join, profile, sendMessage, trips } from '../controllers/student.controller.js';

const router = Router();
router.get('/profile', profile);
router.get('/trips', trips);
router.post('/trips/:id/join', join);
router.post('/days', changeDay);
router.post('/messages', sendMessage);

export default router;
