// Trips, the students on each trip and their pickup order
import mongoose from 'mongoose';
import DriverProfile from '../models/DriverProfile.js';
import PickupOrder from '../models/PickupOrder.js';
import ScheduleException from '../models/ScheduleException.js';
import Route from '../models/Route.js';
import StudentProfile from '../models/StudentProfile.js';
import Trip from '../models/Trip.js';
import User from '../models/User.js';
import Vehicle from '../models/Vehicle.js';
import WeeklySchedule from '../models/WeeklySchedule.js';
import { audit } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';

const slot = (direction) => (direction === 'to_university' ? 'morningTripId' : 'returnTripId');

async function findTrip(req) {
  const trip = await Trip.findOne({ _id: req.params.id, companyId: req.user.companyId });
  if (!trip) throw new ApiError(404, 'Trip not found');
  return trip;
}

// Vehicle and driver must be active and free during this time (DRV-03, VEH-03)
async function checkFree(trip) {
  const { companyId, vehicleId, driverId } = trip;
  const vehicle = await Vehicle.exists({ _id: vehicleId, companyId, isActive: true });
  const driver = await User.exists({ _id: driverId, companyId, role: 'driver', status: 'active' });
  if (!vehicle || !driver) throw new ApiError(400, 'Choose an active vehicle and driver');
  const clash = await Trip.exists({
    _id: { $ne: trip._id }, companyId, isActive: true,
    operatingDays: { $in: trip.operatingDays },
    departureTime: { $lt: trip.endTime }, endTime: { $gt: trip.departureTime },
    $or: [{ vehicleId }, { driverId }],
  });
  if (clash) throw new ApiError(409, 'Driver or vehicle is busy at this time');
}

// Everything the screen needs in one call
export async function listTrips(req, res) {
  const { companyId } = req.user;
  const [trips, vehicles, drivers, students, schedules, orders] = await Promise.all([
    Trip.find({ companyId }).sort('departureTime').lean(),
    Vehicle.find({ companyId }).lean(),
    DriverProfile.find({ companyId }).populate('userId', 'name status').lean(),
    StudentProfile.find({ companyId }).populate('userId', 'name status').populate('universityId', 'name').lean(),
    WeeklySchedule.find({ companyId }).lean(),
    PickupOrder.find({ companyId }).lean(),
  ]);
  const items = trips.map((trip) => ({
    ...trip,
    stops: orders.find((o) => String(o.tripId) === String(trip._id))?.stops ?? [],
  }));
  res.json({ items, vehicles, drivers, students, schedules });
}

export async function createTrip(req, res) {
  const { direction, departureTime, endTime, vehicleId, driverId, operatingDays } = req.body ?? {};
  const { companyId } = req.user;
  if (!Array.isArray(operatingDays) || !operatingDays.length) throw new ApiError(400, 'Choose the days');
  // The single route is created the first time it is needed
  const route = await Route.findOneAndUpdate(
    { companyId },
    { $setOnInsert: { name: 'Sheikhupura - Lahore', homeArea: 'Sheikhupura', destinationArea: 'Lahore' } },
    { upsert: true, new: true }
  );
  const trip = new Trip({ companyId, routeId: route._id, direction, departureTime, endTime, vehicleId, driverId, operatingDays });
  await trip.validate();
  await checkFree(trip);
  await trip.save();
  await audit(req.user, 'create', trip);
  res.status(201).json({ item: trip });
}

export async function setTripActive(req, res) {
  const trip = await findTrip(req);
  trip.isActive = req.body?.isActive === true;
  if (trip.isActive) await checkFree(trip);
  await trip.save();
  await audit(req.user, 'update', trip);
  res.json({ item: trip });
}

// Puts a student on the trip for all its days, at the end of the pickup order
// keep: dates past the cutoff; passing it allows moving from another van
export async function assign(admin, trip, studentId, keep) {
  const { companyId } = admin;
  if (!trip.isActive) throw new ApiError(400, 'Trip is inactive');
  if (!(await User.exists({ _id: studentId, companyId, role: 'student', status: 'active' }))) {
    throw new ApiError(400, 'Choose an active student');
  }
  const field = slot(trip.direction);
  const vehicle = await Vehicle.findById(trip.vehicleId);

  await mongoose.connection.transaction(async (session) => {
    // Writing the trip first makes two requests for the last seat run one after another
    await Trip.updateOne({ _id: trip._id }, { $set: { updatedAt: new Date() } }, { session });
    const week =
      (await WeeklySchedule.findOne({ companyId, studentId }).session(session)) ??
      new WeeklySchedule({ companyId, studentId, days: [] });
    if (keep) {
      const old = week.days.map((d) => d[field]).filter(Boolean);
      // Locked dates keep the van they already had
      for (const date of keep) {
        const before = week.days.find((d) => d.day === new Date(date).getUTCDay())?.[field] ?? null;
        await ScheduleException.updateOne(
          { companyId, studentId, date, direction: trip.direction },
          { $setOnInsert: { tripId: before } },
          { upsert: true, session }
        );
      }
      week.days.forEach((d) => { d[field] = undefined; });
      await PickupOrder.updateMany({ companyId, tripId: { $in: old } }, { $pull: { stops: { studentId } } }, { session });
    }
    for (const day of trip.operatingDays) {
      let entry = week.days.find((d) => d.day === day);
      // A student is never moved silently (ASG-02)
      if (entry?.[field]) throw new ApiError(409, 'Student already has a trip in this direction');
      const taken = await WeeklySchedule.countDocuments({
        companyId, days: { $elemMatch: { day, [field]: trip._id } },
      }).session(session);
      if (taken >= vehicle.seats) throw new ApiError(409, 'Trip is full');
      if (entry) entry[field] = trip._id;
      else week.days.push({ day, [field]: trip._id });
    }
    await week.save({ session });
    await PickupOrder.updateOne(
      { companyId, tripId: trip._id },
      { $push: { stops: { studentId, needsPosition: true } } },
      { upsert: true, session }
    );
    await audit(admin, 'update', trip, session, { after: { added: studentId } });
  });
}

export async function addRider(req, res) {
  await assign(req.user, await findTrip(req), req.body?.studentId);
  res.json({ ok: true });
}

// Picks a van: same university first, then same area, then an empty van
export async function giveVan(admin, studentId, direction, departureTime) {
  const { companyId } = admin;
  const me = await StudentProfile.findOne({ companyId, userId: studentId }).lean();
  const trips = await Trip.find({ companyId, direction, departureTime, isActive: true });
  if (!me || !trips.length) throw new ApiError(400, 'No trip at this time');

  const ranked = await Promise.all(trips.map(async (trip) => {
    const order = await PickupOrder.findOne({ companyId, tripId: trip._id }).lean();
    const ids = order?.stops.map((s) => s.studentId) ?? [];
    const riders = await StudentProfile.find({ companyId, userId: { $in: ids } }).lean();
    const uni = riders.filter((r) => String(r.universityId) === String(me.universityId)).length;
    const area = me.area ? riders.filter((r) => r.area === me.area).length : 0;
    return { trip, score: uni ? 1000 + area * 20 + uni : riders.length ? area : 500 };
  }));

  // A full van is skipped and the next best one is tried
  for (const { trip } of ranked.sort((x, y) => y.score - x.score)) {
    try {
      await assign(admin, trip, studentId);
      return trip;
    } catch (err) {
      if (err.message !== 'Trip is full') throw err;
    }
  }
  throw new ApiError(409, 'All vans at this time are full');
}

export async function autoRider(req, res) {
  const { studentId, direction, departureTime } = req.body ?? {};
  const trip = await giveVan(req.user, studentId, String(direction), String(departureTime));
  res.json({ tripId: trip._id });
}

export async function removeRider(req, res) {
  const trip = await findTrip(req);
  const { companyId } = req.user;
  const { studentId } = req.params;
  const field = slot(trip.direction);
  await mongoose.connection.transaction(async (session) => {
    const week = await WeeklySchedule.findOne({ companyId, studentId }).session(session);
    week?.days.forEach((d) => {
      if (String(d[field]) === String(trip._id)) d[field] = undefined;
    });
    await week?.save({ session });
    await PickupOrder.updateOne({ companyId, tripId: trip._id }, { $pull: { stops: { studentId } } }, { session });
    await audit(req.user, 'update', trip, session, { after: { removed: studentId } });
  });
  res.status(204).end();
}

// Accepts only a reordering of the students already on the trip
export async function saveOrder(req, res) {
  const trip = await findTrip(req);
  const order = await PickupOrder.findOne({ companyId: req.user.companyId, tripId: trip._id });
  const ids = req.body?.studentIds;
  const current = order?.stops.map((s) => String(s.studentId)) ?? [];
  if (!Array.isArray(ids) || String([...ids].sort()) !== String([...current].sort())) {
    throw new ApiError(409, 'The list changed, load it again');
  }
  order.stops = ids.map((studentId) => ({ studentId, needsPosition: false }));
  await order.save();
  await audit(req.user, 'update', trip, undefined, { after: { order: ids } });
  res.json({ ok: true });
}

// Changes a trip's time, van, driver or days; riders move with it
export async function updateTrip(req, res) {
  const trip = await findTrip(req);
  const { companyId } = req.user;
  const { departureTime, endTime, vehicleId, driverId, operatingDays } = req.body ?? {};
  if (!Array.isArray(operatingDays) || !operatingDays.length) throw new ApiError(400, 'Choose the days');
  const before = [...trip.operatingDays];
  trip.set({ departureTime, endTime, vehicleId, driverId, operatingDays });
  await trip.validate();
  if (trip.isActive) await checkFree(trip);
  const order = await PickupOrder.findOne({ companyId, tripId: trip._id }).lean();
  const riders = order?.stops.map((s) => s.studentId) ?? [];
  const vehicle = await Vehicle.findById(trip.vehicleId);
  if (riders.length > vehicle.seats) throw new ApiError(409, 'Trip is full');

  const field = slot(trip.direction);
  const added = trip.operatingDays.filter((d) => !before.includes(d));
  const removed = before.filter((d) => !trip.operatingDays.includes(d));
  await mongoose.connection.transaction(async (session) => {
    const weeks = await WeeklySchedule.find({ companyId, studentId: { $in: riders } }).session(session);
    for (const week of weeks) {
      week.days.forEach((d) => {
        if (removed.includes(d.day) && String(d[field]) === String(trip._id)) d[field] = undefined;
      });
      for (const day of added) {
        const entry = week.days.find((d) => d.day === day);
        if (entry?.[field]) throw new ApiError(409, 'Student already has a trip in this direction');
        if (entry) entry[field] = trip._id;
        else week.days.push({ day, [field]: trip._id });
      }
      await week.save({ session });
    }
    await trip.save({ session });
    await audit(req.user, 'update', trip, session, { after: { departureTime, endTime, vehicleId, driverId, operatingDays } });
  });
  res.json({ item: trip });
}

// The admin sets a student's whole week; each day can have a different time
export async function setSchedule(req, res) {
  const { companyId } = req.user;
  const studentId = req.params.id;
  const days = req.body?.days;
  if (!Array.isArray(days) || new Set(days.map((d) => d.day)).size !== days.length) throw new ApiError(400, 'Check the schedule');
  if (!(await User.exists({ _id: studentId, companyId, role: 'student', status: 'active' }))) {
    throw new ApiError(400, 'Choose an active student');
  }
  const fields = { morningTripId: 'to_university', returnTripId: 'from_university' };

  await mongoose.connection.transaction(async (session) => {
    const clean = [];
    for (const { day, ...picked } of days) {
      const entry = { day };
      for (const [field, direction] of Object.entries(fields)) {
        if (!picked[field]) continue;
        const trip = await Trip.findOne({ _id: picked[field], companyId, direction, isActive: true, operatingDays: day }).session(session);
        if (!trip) throw new ApiError(400, 'This trip does not run that day');
        // Writing the trip first makes two requests for the last seat run one after another
        await Trip.updateOne({ _id: trip._id }, { $set: { updatedAt: new Date() } }, { session });
        const { seats } = await Vehicle.findById(trip.vehicleId).session(session);
        const taken = await WeeklySchedule.countDocuments({
          companyId, studentId: { $ne: studentId }, days: { $elemMatch: { day, [field]: trip._id } },
        }).session(session);
        if (taken >= seats) throw new ApiError(409, 'Trip is full');
        entry[field] = trip._id;
      }
      clean.push(entry);
    }
    const week =
      (await WeeklySchedule.findOne({ companyId, studentId }).session(session)) ??
      new WeeklySchedule({ companyId, studentId });
    week.days = clean;
    await week.save({ session });

    // Pickup lists follow the week: leave unused trips, join new ones at the end
    const used = [...new Set(clean.flatMap((d) => [d.morningTripId, d.returnTripId]).filter(Boolean).map(String))];
    await PickupOrder.updateMany({ companyId, tripId: { $nin: used } }, { $pull: { stops: { studentId } } }, { session });
    for (const tripId of used) {
      const has = await PickupOrder.exists({ companyId, tripId, 'stops.studentId': studentId }).session(session);
      if (!has) {
        await PickupOrder.updateOne({ companyId, tripId }, { $push: { stops: { studentId, needsPosition: true } } }, { upsert: true, session });
      }
    }
    await audit(req.user, 'update', week, session, { after: { days: clean } });
  });
  res.json({ ok: true });
}

// Removes a trip for good: its riders lose this time; past trip records keep their own copy
export async function deleteTrip(req, res) {
  const trip = await findTrip(req);
  const { companyId } = req.user;
  const field = slot(trip.direction);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  await mongoose.connection.transaction(async (session) => {
    await WeeklySchedule.updateMany(
      { companyId, [`days.${field}`]: trip._id },
      { $unset: { [`days.$[d].${field}`]: 1 } },
      { arrayFilters: [{ [`d.${field}`]: trip._id }], session }
    );
    // One-day moves onto this trip are dropped, so those students go back to their usual time
    await ScheduleException.deleteMany({ companyId, tripId: trip._id, date: { $gte: today } }, { session });
    await PickupOrder.deleteOne({ companyId, tripId: trip._id }, { session });
    await audit(req.user, 'delete', trip, session);
    await trip.deleteOne({ session });
  });
  res.status(204).end();
}
