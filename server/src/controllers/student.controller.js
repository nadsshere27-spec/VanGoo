// What a student may see and do; every query is limited to their own records
import mongoose from 'mongoose';
import Company from '../models/Company.js';
import Feedback from '../models/Feedback.js';
import FeeRecord from '../models/FeeRecord.js';
import ScheduleException from '../models/ScheduleException.js';
import StudentProfile from '../models/StudentProfile.js';
import Trip from '../models/Trip.js';
import Vehicle from '../models/Vehicle.js';
import WeeklySchedule from '../models/WeeklySchedule.js';
import { audit } from '../services/audit.service.js';
import { ensureMonthlyFees, withStatus } from '../services/fee.service.js';
import { isOpen, nextDates, slot, takenOn, weekday } from '../services/schedule.service.js';
import { ApiError } from '../utils/ApiError.js';
import { assign } from './trip.controller.js';

const DIRECTIONS = ['to_university', 'from_university'];

export async function profile(req, res) {
  const { companyId, _id } = req.user;
  await ensureMonthlyFees(companyId);
  const details = await StudentProfile.findOne({ companyId, userId: _id }).populate('universityId', 'name');
  const fees = await FeeRecord.find({ companyId, studentId: _id }).sort({ period: -1 });
  res.json({ details, fees: fees.map(withStatus) });
}

// Weekly vans with free seats, and the next 7 days after one-day changes
export async function trips(req, res) {
  const { companyId, _id } = req.user;
  const [all, week, changes, company] = await Promise.all([
    Trip.find({ companyId, isActive: true }).sort('departureTime')
      .populate('vehicleId', 'plateNumber seats isActive').populate('driverId', 'name status').lean(),
    WeeklySchedule.find({ companyId }).lean(),
    ScheduleException.find({ companyId, studentId: _id }).lean(),
    Company.findById(companyId),
  ]);
  const own = week.find((w) => String(w.studentId) === String(_id))?.days ?? [];
  const items = all
    .filter((t) => t.vehicleId?.isActive && t.driverId?.status === 'active')
    .map((t) => {
      const field = slot(t.direction);
      const taken = Math.max(0, ...t.operatingDays.map((day) =>
        week.filter((w) => w.days.some((d) => d.day === day && String(d[field]) === String(t._id))).length));
      return {
        id: String(t._id), direction: t.direction, time: t.departureTime, ends: t.endTime, days: t.operatingDays,
        plate: t.vehicleId.plateNumber, driver: t.driverId.name, left: t.vehicleId.seats - taken,
        mine: own.some((d) => String(d[field]) === String(t._id)),
      };
    });
  const days = nextDates(7).map((date) => ({
    date, day: weekday(date), open: isOpen(date, company.cutoffTime),
    rides: DIRECTIONS.map((direction) => {
      const change = changes.find((c) => c.date === date && c.direction === direction);
      const usual = own.find((d) => d.day === weekday(date))?.[slot(direction)];
      return { direction, tripId: String((change ? change.tripId : usual) ?? ''), changed: !!change };
    }),
  }));
  res.json({ items, days, cutoff: company.cutoffTime });
}

// Sets or changes the weekly van; days already past the cutoff keep the old one
export async function join(req, res) {
  const trip = await Trip.findOne({ _id: req.params.id, companyId: req.user.companyId, isActive: true });
  if (!trip) throw new ApiError(404, 'Trip not found');
  const { cutoffTime } = await Company.findById(req.user.companyId);
  const keep = nextDates(3).filter((date) => !isOpen(date, cutoffTime));
  await assign(req.user, trip, req.user._id, keep);
  res.json({ ok: true });
}

// One date only: another van, no ride, or back to the usual one
export async function changeDay(req, res) {
  const { companyId, _id } = req.user;
  const { date, direction, choice } = req.body ?? {};
  const company = await Company.findById(companyId);
  if (!nextDates(14).includes(date) || !DIRECTIONS.includes(direction)) throw new ApiError(400, 'Choose a day');
  if (!isOpen(date, company.cutoffTime)) throw new ApiError(403, 'The cutoff time has passed');
  const key = { companyId, studentId: _id, date, direction };

  await mongoose.connection.transaction(async (session) => {
    const week = await WeeklySchedule.findOne({ companyId, studentId: _id }).session(session);
    const usual = week?.days.find((d) => d.day === weekday(date))?.[slot(direction)];
    const tripId = choice === 'usual' ? usual : choice === 'none' ? null : choice;
    if (tripId) {
      const trip = await Trip.findOne({ _id: tripId, companyId, direction, isActive: true, operatingDays: weekday(date) }).session(session);
      if (!trip) throw new ApiError(400, 'This van does not run that day');
      // Writing the trip first makes two requests for the last seat run one after another
      await Trip.updateOne({ _id: trip._id }, { $set: { updatedAt: new Date() } }, { session });
      await ScheduleException.deleteOne(key, { session });
      const { seats } = await Vehicle.findById(trip.vehicleId).session(session);
      // A returning student is already counted by their weekly seat
      const taken = (await takenOn(trip, date, session)) - (String(tripId) === String(usual) ? 1 : 0);
      if (taken >= seats) throw new ApiError(409, 'Trip is full');
    }
    if (choice === 'usual') await ScheduleException.deleteOne(key, { session });
    else await ScheduleException.updateOne(key, { $set: { tripId } }, { upsert: true, session });
    await audit(req.user, 'update', week ?? req.user, session, { after: { date, direction, tripId } });
  });
  res.json({ ok: true });
}

export async function sendMessage(req, res) {
  const { companyId, _id } = req.user;
  const message = typeof req.body?.message === 'string' ? req.body.message : '';
  // At most five open messages, so the inbox cannot be flooded
  if ((await Feedback.countDocuments({ companyId, studentId: _id, isDone: false })) >= 5) throw new ApiError(429, 'Please wait for a reply');
  await Feedback.create({ companyId, studentId: _id, message });
  res.status(201).json({ ok: true });
}
