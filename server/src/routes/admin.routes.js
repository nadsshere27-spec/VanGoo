// Addresses under /api/admin
import { Router } from 'express';
import { create, createDriver, createStudent, list, setActive } from '../controllers/admin.controller.js';
import DriverProfile from '../models/DriverProfile.js';
import FeeRecord from '../models/FeeRecord.js';
import StudentProfile from '../models/StudentProfile.js';
import University from '../models/University.js';
import Vehicle from '../models/Vehicle.js';

const router = Router();

router.route('/universities').get(list(University)).post(create(University, ['name', 'address']));
router.route('/vehicles').get(list(Vehicle)).post(create(Vehicle, ['plateNumber', 'type', 'seats']));
router.patch('/vehicles/:id', setActive(Vehicle));
router.route('/students').get(list(StudentProfile, 'userId')).post(createStudent);
router.get('/fees', list(FeeRecord));
router.route('/drivers').get(list(DriverProfile, 'userId')).post(createDriver);

export default router;
