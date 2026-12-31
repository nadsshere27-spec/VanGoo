// Dates, the cutoff rule and seat counts for single days (Pakistan time)
import ScheduleException from '../models/ScheduleException.js';
import WeeklySchedule from '../models/WeeklySchedule.js';

export const slot = (direction) => (direction === 'to_university' ? 'morningTripId' : 'returnTripId');
const now = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Karachi' });
const shift = (date, days) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);
export const weekday = (date) => new Date(date).getUTCDay();
export const nextDates = (count) => Array.from({ length: count }, (_, i) => shift(now().slice(0, 10), i));

// Open until 4 hours before departure (Pakistan is UTC+5); exactly at the cutoff is already late
export const departsAt = (date, time) => Date.parse(`${date}T${time}:00+05:00`);
export const isOpen = (date, time) => Date.now() < departsAt(date, time) - 4 * 36e5;

// Seats taken on one date: weekly riders still coming, plus one-day joiners
export async function takenOn(trip, date, session = null) {
  const field = slot(trip.direction);
  const away = await ScheduleException.find({ companyId: trip.companyId, date, direction: trip.direction }).session(session);
  const weekly = await WeeklySchedule.countDocuments({
    companyId: trip.companyId,
    studentId: { $nin: away.map((e) => e.studentId) },
    days: { $elemMatch: { day: weekday(date), [field]: trip._id } },
  }).session(session);
  return weekly + away.filter((e) => String(e.tripId) === String(trip._id)).length;
}
