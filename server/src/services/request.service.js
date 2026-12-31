// Late schedule changes: the student asks, the admin decides
import mongoose from 'mongoose';
import ChangeRequest from '../models/ChangeRequest.js';
import ScheduleException from '../models/ScheduleException.js';
import StudentProfile from '../models/StudentProfile.js';
import Trip from '../models/Trip.js';
import Vehicle from '../models/Vehicle.js';
import WeeklySchedule from '../models/WeeklySchedule.js';
import { departsAt, isOpen, nextDates, slot, takenOn, weekday } from './schedule.service.js';
import { audit } from './audit.service.js';
import { ApiError } from '../utils/ApiError.js';

// The van the student rides now, and the one they would move to
async function involved({ companyId, studentId, date, direction }, requestedTripId, session = null) {
  const change = await ScheduleException.findOne({ companyId, studentId, date, direction }).session(session);
  const week = await WeeklySchedule.findOne({ companyId, studentId }).session(session);
  const usual = week?.days.find((d) => d.day === weekday(date))?.[slot(direction)];
  const before = change ? change.tripId : usual;
  const trips = await Trip.find({ companyId, _id: { $in: [before, requestedTripId].filter(Boolean) } }).session(session);
  return { usual, trips };
}

// No request is accepted or approved within 60 minutes of departure
const tooLate = (date, trips) => trips.some((t) => Date.now() >= departsAt(date, t.departureTime) - 60 * 60000);

export async function createRequest(user, { date, direction, choice }) {
  const { companyId, _id } = user;
  if (!nextDates(14).includes(date) || !['to_university', 'from_university'].includes(direction)) throw new ApiError(400, 'Choose a day');
  const requestedTripId = choice === 'none' ? null : choice;
  if (requestedTripId && !(await Trip.exists({ _id: requestedTripId, companyId, direction, isActive: true, operatingDays: weekday(date) }))) {
    throw new ApiError(400, 'This van does not run that day');
  }
  const data = { companyId, studentId: _id, type: 'schedule', date, direction };
  const { trips } = await involved(data, requestedTripId);
  if (trips.every((t) => isOpen(date, t.departureTime))) throw new ApiError(400, 'You can still change this yourself');
  if (tooLate(date, trips)) throw new ApiError(422, 'Too late for this van');
  if (await ChangeRequest.exists({ ...data, status: 'pending' })) throw new ApiError(429, 'Already waiting for the admin');
  await ChangeRequest.create({ ...data, requestedTripId });
}

export async function decideRequest(admin, id, { approve, reason }) {
  const { companyId } = admin;
  await mongoose.connection.transaction(async (session) => {
    // Only a pending request can be claimed, so the first admin decision wins
    const request = await ChangeRequest.findOneAndUpdate(
      { _id: id, companyId, status: 'pending' },
      { status: approve ? 'approved' : 'rejected', reason: String(reason ?? '').slice(0, 200), decidedBy: admin._id, decidedAt: new Date() },
      { new: true, session }
    );
    if (!request) throw new ApiError(409, 'Already decided');

    // Address and university requests change the profile itself
    if (approve && request.type !== 'schedule') {
      const change = request.type === 'address' ? { homeAddress: request.newAddress } : { universityId: request.newUniversityId };
      const before = await StudentProfile.findOneAndUpdate({ companyId, userId: request.studentId }, change, { session });
      if (!before) throw new ApiError(404, 'Student not found');
      return audit(admin, 'update', request, session, { before: { homeAddress: before.homeAddress, universityId: before.universityId }, after: change });
    }

    if (approve) {
      const { studentId, date, direction, requestedTripId } = request;
      const { usual, trips } = await involved(request, requestedTripId, session);
      if (tooLate(date, trips)) throw new ApiError(422, 'Too late for this van');
      const key = { companyId, studentId, date, direction };
      if (requestedTripId) {
        const trip = trips.find((t) => String(t._id) === String(requestedTripId));
        if (!trip?.isActive) throw new ApiError(409, 'This van is not available');
        await Trip.updateOne({ _id: trip._id }, { $set: { updatedAt: new Date() } }, { session });
        await ScheduleException.deleteOne(key, { session });
        const { seats } = await Vehicle.findById(trip.vehicleId).session(session);
        // Throwing undoes everything, so the request stays pending and the old van stays
        const taken = (await takenOn(trip, date, session)) - (String(requestedTripId) === String(usual) ? 1 : 0);
        if (taken >= seats) throw new ApiError(409, 'Trip is full');
      }
      await ScheduleException.updateOne(key, { $set: { tripId: requestedTripId } }, { upsert: true, session });
    }
    await audit(admin, 'update', request, session, { after: { status: request.status } });
  });
}
