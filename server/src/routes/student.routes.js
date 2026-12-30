// Addresses under /api/student
import { Router } from 'express';
import { join, profile, trips } from '../controllers/student.controller.js';

const router = Router();
router.get('/profile', profile);
router.get('/trips', trips);
router.post('/trips/:id/join', join);

export default router;
