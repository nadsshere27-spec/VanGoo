// Addresses under /api/student
import { Router } from 'express';
import { profile } from '../controllers/student.controller.js';

const router = Router();
router.get('/profile', profile);

export default router;
