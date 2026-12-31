// Addresses under /api/admin
import { Router } from 'express';
import { create, createDriver, createStudent, list, remove, update, updateAccount, createFee, updateFee, listFees } from '../controllers/admin.controller.js';
import { addRider, autoRider, createTrip, deleteTrip, listTrips, removeRider, saveOrder, setSchedule, setTripActive, updateTrip } from '../controllers/trip.controller.js';
import { closeMessage, listMessages } from '../controllers/message.controller.js';
import DriverProfile from '../models/DriverProfile.js';
import FeeRecord from '../models/FeeRecord.js';
import StudentProfile from '../models/StudentProfile.js';
import Trip from '../models/Trip.js';
import University from '../models/University.js';
import Vehicle from '../models/Vehicle.js';

import { decide, listRequests } from '../controllers/request.controller.js';

import { listAudit } from '../controllers/audit.controller.js';

const router = Router();

router.route('/universities').get(list(University)).post(create(University, ['name', 'address']));
router.route('/vehicles').get(list(Vehicle)).post(create(Vehicle, ['plateNumber', 'type', 'seats']));
router.route('/universities/:id')
  .patch(update(University, ['name', 'address']))
  .delete(remove(University, StudentProfile, 'universityId'));
router.route('/vehicles/:id')
  .patch(update(Vehicle, ['plateNumber', 'seats']))
  .delete(remove(Vehicle, Trip, 'vehicleId'));
router.patch('/students/:id', updateAccount(StudentProfile, ['contactNumber', 'homeAddress', 'area', 'landmark', 'email']));
router.patch('/drivers/:id', updateAccount(DriverProfile, ['contactNumber']));
router.route('/students').get(list(StudentProfile, 'userId')).post(createStudent);
router.route('/fees').get(listFees).post(createFee);
router.patch('/fees/:id', updateFee);
router.route('/drivers').get(list(DriverProfile, 'userId')).post(createDriver);

router.route('/trips').get(listTrips).post(createTrip);
router.post('/trips/auto', autoRider);
router.patch('/trips/:id', setTripActive);
router.put('/trips/:id', updateTrip);
router.delete('/trips/:id', deleteTrip);
router.put('/students/:id/schedule', setSchedule);
router.post('/trips/:id/riders', addRider);
router.delete('/trips/:id/riders/:studentId', removeRider);
router.put('/trips/:id/order', saveOrder);

router.get('/requests', listRequests);
router.patch('/requests/:id', decide);
router.get('/audit', listAudit);
router.get('/messages', listMessages);
router.patch('/messages/:id', closeMessage);

export default router;
