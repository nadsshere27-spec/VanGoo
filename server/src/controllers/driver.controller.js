// Driver-only views and actions. Every query is limited to the signed-in driver.
import Conversation from '../models/Conversation.js';
import DriverProfile from '../models/DriverProfile.js';
import Message from '../models/Message.js';
import PickupOrder from '../models/PickupOrder.js';
import PickupRecord from '../models/PickupRecord.js';
import ScheduleException from '../models/ScheduleException.js';
import StudentProfile from '../models/StudentProfile.js';
import Trip from '../models/Trip.js';
import TripInstance from '../models/TripInstance.js';
import User from '../models/User.js';
import Vehicle from '../models/Vehicle.js';
import WeeklySchedule from '../models/WeeklySchedule.js';
import { ApiError } from '../utils/ApiError.js';

const slot = (direction) => direction === 'to_university' ? 'morningTripId' : 'returnTripId';
const dateInPakistan = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
};
const dayOf = (date) => new Date(`${date}T12:00:00+05:00`).getDay();
const addDay = (date, amount) => {
  const d = new Date(`${date}T12:00:00+05:00`);
  d.setDate(d.getDate() + amount);
  return dateInPakistan(d);
};
const timeInPakistan = () =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const statuses = ['pending', 'picked_up', 'student_absent', 'unable_to_contact', 'issue_reported', 'dropped_off'];

async function studentsForTrip(companyId, trip, date, schedules, exceptions, stops) {
  const field = slot(trip.direction);
  const usual = schedules
    .filter((w) => w.days.some((d) => d.day === dayOf(date) && String(d[field] ?? '') === String(trip._id)))
    .map((w) => String(w.studentId));
  const changed = exceptions.filter((e) => e.direction === trip.direction && e.date === date);
  const removed = new Set(changed.map((e) => String(e.studentId)));
  const added = new Set(changed.filter((e) => String(e.tripId ?? '') === String(trip._id)).map((e) => String(e.studentId)));
  const allowed = new Set([...usual.filter((id) => !removed.has(id)), ...added]);
  const ordered = stops.map((s) => String(s.studentId)).filter((id) => allowed.has(id));
  if (!ordered.length) return [];
  const users = await User.find({ _id: { $in: ordered }, companyId, role: 'student', status: 'active' }).select('name').lean();
  const profiles = await StudentProfile.find({ companyId, userId: { $in: users.map((u) => u._id) } })
    .populate('universityId', 'name address').lean();
  const byUser = new Map(users.map((u) => [String(u._id), u]));
  const byProfile = new Map(profiles.map((p) => [String(p.userId), p]));
  return ordered.map((id, index) => {
    const user = byUser.get(id);
    const profile = byProfile.get(id);
    if (!user || !profile) return null;
    const university = profile.universityId ?? {};
    return {
      studentId: id, name: user.name, contactNumber: profile.contactNumber,
      area: profile.area, homeAddress: profile.homeAddress, landmark: profile.landmark,
      university: university.name ?? '', universityAddress: university.address ?? '',
      pickupAddress: trip.direction === 'to_university' ? profile.homeAddress : university.address,
      pickupArea: trip.direction === 'to_university' ? profile.area : university.name,
      pickupLandmark: trip.direction === 'to_university' ? profile.landmark : '',
      dropLandmark: trip.direction === 'from_university' ? profile.landmark : '',
      dropAddress: trip.direction === 'to_university' ? university.address : profile.homeAddress,
      dropArea: trip.direction === 'to_university' ? university.name : profile.area,
      order: index + 1,
    };
  }).filter(Boolean);
}

export async function dashboard(req, res) {
  const { companyId, _id: driverId } = req.user;
  const today = dateInPakistan();
  const dates = [today, addDay(today, 1)];
  const [trips, schedules, exceptions, orders] = await Promise.all([
    Trip.find({ companyId, driverId, isActive: true }).sort('departureTime').lean(),
    WeeklySchedule.find({ companyId }).lean(),
    ScheduleException.find({ companyId, date: { $in: dates } }).lean(),
    PickupOrder.find({ companyId }).lean(),
  ]);
  const vehicles = await Vehicle.find({ companyId, _id: { $in: trips.map((t) => t.vehicleId) } }).lean();
  const vehicleMap = new Map(vehicles.map((v) => [String(v._id), v]));
  const result = [];
  for (const date of dates) {
    for (const trip of trips.filter((t) => t.operatingDays.includes(dayOf(date)))) {
      const order = orders.find((o) => String(o.tripId) === String(trip._id));
      const students = await studentsForTrip(companyId, trip, date, schedules, exceptions, order?.stops ?? []);
      const vehicle = vehicleMap.get(String(trip.vehicleId));
      if (!vehicle) continue;
      const instance = await TripInstance.findOneAndUpdate(
        { companyId, tripId: trip._id, date },
        { $setOnInsert: {
          companyId, tripId: trip._id, date, departureTime: trip.departureTime, endTime: trip.endTime,
          vehicleId: trip.vehicleId, driverId, capacity: vehicle.seats, seatsBooked: students.length,
        } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      if (students.length) {
        await PickupRecord.bulkWrite(students.map((student) => ({
          updateOne: {
            filter: { companyId, tripInstanceId: instance._id, studentId: student.studentId },
            update: { $setOnInsert: { companyId, tripInstanceId: instance._id, studentId: student.studentId } },
            upsert: true,
          },
        })));
      }
      const records = await PickupRecord.find({ companyId, tripInstanceId: instance._id }).lean();
      const recordMap = new Map(records.map((r) => [String(r.studentId), r]));
      result.push({
        id: String(instance._id), tripId: String(trip._id), date, direction: trip.direction,
        departureTime: trip.departureTime, endTime: trip.endTime, vehicle: vehicle.plateNumber,
        capacity: vehicle.seats, students: students.map((student) => ({
          ...student, status: recordMap.get(student.studentId)?.status ?? 'pending',
          note: recordMap.get(student.studentId)?.note ?? '',
        })),
      });
    }
  }
  res.json({ today, items: result.sort((a, b) => a.date.localeCompare(b.date) || a.departureTime.localeCompare(b.departureTime)), syncedAt: new Date().toISOString() });
}

async function ownInstance(req, instanceId) {
  const instance = await TripInstance.findOne({ _id: instanceId, companyId: req.user.companyId, driverId: req.user._id });
  if (!instance) throw new ApiError(404, 'Trip not found');
  return instance;
}

export async function updatePickup(req, res) {
  const instance = await ownInstance(req, req.params.instanceId);
  const { status, note = '' } = req.body ?? {};
  if (!statuses.includes(status) || typeof note !== 'string' || note.length > 240) throw new ApiError(400, 'Choose a valid status');
  if (status === 'issue_reported' && !note.trim()) throw new ApiError(400, 'Add a short note');
  if (instance.date !== dateInPakistan()) throw new ApiError(403, 'Pickup status can only be updated on the trip day');
  const now = toMinutes(timeInPakistan());
  if (now > toMinutes(instance.endTime) + 30) throw new ApiError(403, 'The 30-minute correction window has passed');
  const [trip, schedules, exceptions, order] = await Promise.all([
    Trip.findOne({ _id: instance.tripId, companyId: req.user.companyId, driverId: req.user._id }).lean(),
    WeeklySchedule.find({ companyId: req.user.companyId }).lean(),
    ScheduleException.find({ companyId: req.user.companyId, date: instance.date }).lean(),
    PickupOrder.findOne({ companyId: req.user.companyId, tripId: instance.tripId }).lean(),
  ]);
  if (!trip) throw new ApiError(404, 'Trip not found');
  const assigned = await studentsForTrip(req.user.companyId, trip, instance.date, schedules, exceptions, order?.stops ?? []);
  if (!assigned.some((item) => item.studentId === String(req.params.studentId))) {
    throw new ApiError(403, 'Student is not assigned to this trip on this date');
  }
  const record = await PickupRecord.findOneAndUpdate(
    { companyId: req.user.companyId, tripInstanceId: instance._id, studentId: req.params.studentId },
    {
      $set: { status, ...(status === 'issue_reported' ? { note: note.trim() } : { note: '' }) },
      $push: { history: { status, changedBy: req.user._id, changedAt: new Date() } },
      $setOnInsert: { companyId: req.user.companyId, tripInstanceId: instance._id, studentId: req.params.studentId },
    },
    { upsert: true, new: true, runValidators: true }
  );
  res.json({ item: record });
}

async function assertAssigned(req, studentId) {
  if (!(await User.exists({ _id: studentId, companyId: req.user.companyId, role: 'student', status: 'active' }))) {
    throw new ApiError(404, 'Student not found');
  }
  const tripIds = await Trip.find({ companyId: req.user.companyId, driverId: req.user._id, isActive: true }).distinct('_id');
  const order = await PickupOrder.exists({ companyId: req.user.companyId, tripId: { $in: tripIds }, 'stops.studentId': studentId });
  if (!order) throw new ApiError(403, 'This student is not assigned to your trips');
}

export async function listConversations(req, res) {
  const conversations = await Conversation.find({ companyId: req.user.companyId, driverId: req.user._id })
    .populate('studentId', 'name').lean();
  const items = await Promise.all(conversations.map(async (conversation) => {
    const [last] = await Message.find({ conversationId: conversation._id, isHidden: false }).sort('-createdAt').limit(1).lean();
    const unread = await Message.countDocuments({ conversationId: conversation._id, recipientId: req.user._id, readAt: null });
    return { id: String(conversation._id), studentId: String(conversation.studentId?._id), name: conversation.studentId?.name ?? 'Student', unread, lastMessage: last?.text ?? '', updatedAt: last?.createdAt ?? conversation.updatedAt };
  }));
  res.json({ items: items.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)), unread: items.reduce((sum, item) => sum + item.unread, 0) });
}

export async function conversation(req, res) {
  await assertAssigned(req, req.params.studentId);
  const conversation = await Conversation.findOneAndUpdate(
    { companyId: req.user.companyId, driverId: req.user._id, studentId: req.params.studentId },
    { $setOnInsert: { companyId: req.user.companyId, driverId: req.user._id, studentId: req.params.studentId } },
    { upsert: true, new: true }
  );
  const items = await Message.find({ conversationId: conversation._id, isHidden: false }).sort('createdAt').lean();
  await Message.updateMany({ conversationId: conversation._id, recipientId: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ conversationId: String(conversation._id), items });
}

export async function sendMessage(req, res) {
  await assertAssigned(req, req.params.studentId);
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 500) throw new ApiError(400, 'Message must be 1 to 500 characters');
  const conversation = await Conversation.findOneAndUpdate(
    { companyId: req.user.companyId, driverId: req.user._id, studentId: req.params.studentId },
    { $setOnInsert: { companyId: req.user.companyId, driverId: req.user._id, studentId: req.params.studentId } },
    { upsert: true, new: true }
  );
  const item = await Message.create({
    companyId: req.user.companyId, conversationId: conversation._id,
    senderId: req.user._id, recipientId: req.params.studentId, text,
  });
  res.status(201).json({ item });
}

export async function profile(req, res) {
  const details = await DriverProfile.findOne({ companyId: req.user.companyId, userId: req.user._id }).select('-photo.data').lean();
  res.json({ details, user: { name: req.user.name, username: req.user.username, status: req.user.status } });
}

export async function photo(req, res) {
  const details = await DriverProfile.findOne({ companyId: req.user.companyId, userId: req.user._id }).select('+photo.data +photo.contentType').lean();
  if (!details?.photo?.data) return res.status(404).end();
  res.set('Content-Type', details.photo.contentType);
  res.set('Cache-Control', 'private, no-store');
  res.send(details.photo.data);
}

export async function savePhoto(req, res) {
  const { data, contentType } = req.body ?? {};
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType) || typeof data !== 'string') throw new ApiError(400, 'Choose a JPG, PNG or WebP image');
  const match = data.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match || match[1] !== contentType) throw new ApiError(400, 'The image could not be read');
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 1024 * 1024) throw new ApiError(400, 'Photo must be 1 MB or smaller');
  const signatures = {
    'image/jpeg': buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
    'image/png': buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/webp': buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP',
  };
  if (!signatures[contentType]) throw new ApiError(400, 'Unsupported image file');
  await DriverProfile.updateOne(
    { companyId: req.user.companyId, userId: req.user._id },
    { $set: { 'photo.data': buffer, 'photo.contentType': contentType } }
  );
  res.json({ ok: true });
}
