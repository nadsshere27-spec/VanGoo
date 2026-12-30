// What a student may see: only their own profile and fees
import Trip from '../models/Trip.js';
import WeeklySchedule from '../models/WeeklySchedule.js';
import { ApiError } from '../utils/ApiError.js';
import { assign } from './trip.controller.js';
import FeeRecord from '../models/FeeRecord.js';
import StudentProfile from '../models/StudentProfile.js';
import { ensureMonthlyFees, withStatus } from '../services/fee.service.js';

export async function profile(req, res) {
  const { companyId, _id } = req.user;
  await ensureMonthlyFees(companyId);
  const details = await StudentProfile.findOne({ companyId, userId: _id }).populate('universityId', 'name');
  const fees = await FeeRecord.find({ companyId, studentId: _id }).sort({ period: -1 });
  res.json({ details, fees: fees.map(withStatus) });
}

// Active trips with their van, driver and free seats, plus the student's own slots
export async function trips(req, res) {
  const { companyId, _id } = req.user;
  const [all, week] = await Promise.all([
    Trip.find({ companyId, isActive: true }).sort('departureTime')
      .populate('vehicleId', 'plateNumber seats isActive').populate('driverId', 'name status').lean(),
    WeeklySchedule.find({ companyId }).lean(),
  ]);
  const own = week.find((w) => String(w.studentId) === String(_id))?.days ?? [];
  const items = all
    .filter((t) => t.vehicleId?.isActive && t.driverId?.status === 'active')
    .map((t) => {
      const field = t.direction === 'to_university' ? 'morningTripId' : 'returnTripId';
      // The busiest operating day decides how many seats are left
      const taken = Math.max(0, ...t.operatingDays.map((day) =>
        week.filter((w) => w.days.some((d) => d.day === day && String(d[field]) === String(t._id))).length));
      return {
        id: t._id, direction: t.direction, time: t.departureTime,
        plate: t.vehicleId.plateNumber, driver: t.driverId.name,
        left: t.vehicleId.seats - taken,
        mine: own.some((d) => String(d[field]) === String(t._id)),
      };
    });
  // Full vans are not shown, except the student's own (SCH-03)
  res.json({ items: items.filter((i) => i.mine || i.left > 0) });
}

// The student takes a seat for themselves; the seat check is repeated inside assign
export async function join(req, res) {
  const trip = await Trip.findOne({ _id: req.params.id, companyId: req.user.companyId });
  if (!trip) throw new ApiError(404, 'Trip not found');
  await assign(req.user, trip, req.user._id);
  res.json({ ok: true });
}
