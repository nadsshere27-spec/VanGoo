// Addresses under /api/student
import { Router } from 'express';
import { changeDay, confirmPickup, join, profile, sendMessage, trips } from '../controllers/student.controller.js';

import { askAdmin } from '../controllers/request.controller.js';

import { askProfileChange, listChats, profileRequests, readChat, writeChat } from '../controllers/studentExtra.controller.js';
import { chatLimiter } from '../middleware/rateLimit.js';

const router = Router();
router.get('/chat', listChats);
router.get('/chat/:driverId', readChat);
router.post('/chat/:driverId', chatLimiter, writeChat);
router.get('/profile-requests', profileRequests);
router.post('/profile-requests', askProfileChange);
router.get('/profile', profile);
router.get('/trips', trips);
router.post('/trips/:id/join', join);
router.post('/days', changeDay);
router.post('/confirm', confirmPickup);
router.post('/requests', askAdmin);
router.post('/messages', sendMessage);

export default router;
