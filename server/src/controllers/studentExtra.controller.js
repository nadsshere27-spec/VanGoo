// Student chat with their own driver, and address or university requests
import ChangeRequest from '../models/ChangeRequest.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import ScheduleException from '../models/ScheduleException.js';
import Trip from '../models/Trip.js';
import University from '../models/University.js';
import WeeklySchedule from '../models/WeeklySchedule.js';
import { nextDates } from '../services/schedule.service.js';
import { ApiError } from '../utils/ApiError.js';

// Drivers of the vans this student rides weekly or has joined for a coming day
async function myDrivers({ companyId, _id }) {
  const week = await WeeklySchedule.findOne({ companyId, studentId: _id });
  const oneDay = await ScheduleException.find({ companyId, studentId: _id, date: { $gte: nextDates(1)[0] } });
  const ids = [...(week?.days ?? []).flatMap((d) => [d.morningTripId, d.returnTripId]), ...oneDay.map((e) => e.tripId)].filter(Boolean);
  const trips = await Trip.find({ companyId, _id: { $in: ids }, isActive: true }).populate('driverId', 'name status');
  return new Map(trips.filter((t) => t.driverId?.status === 'active').map((t) => [String(t.driverId._id), t.driverId.name]));
}

export async function listChats(req, res) {
  const drivers = await myDrivers(req.user);
  const items = await Promise.all([...drivers].map(async ([id, name]) => {
    const chat = await Conversation.findOne({ companyId: req.user.companyId, studentId: req.user._id, driverId: id });
    const unread = chat ? await Message.countDocuments({ conversationId: chat._id, recipientId: req.user._id, readAt: null, isHidden: false }) : 0;
    return { id, name, unread };
  }));
  res.json({ items });
}

// Finds or creates the chat, only for one of the student's own drivers
async function chatWith(req) {
  if (!(await myDrivers(req.user)).has(req.params.driverId)) throw new ApiError(403, 'Not your driver');
  const key = { companyId: req.user.companyId, studentId: req.user._id, driverId: req.params.driverId };
  return Conversation.findOneAndUpdate(key, { $setOnInsert: key }, { upsert: true, new: true });
}

export async function readChat(req, res) {
  const chat = await chatWith(req);
  const items = await Message.find({ conversationId: chat._id, isHidden: false }).sort('createdAt').select('text senderId createdAt');
  await Message.updateMany({ conversationId: chat._id, recipientId: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ items, me: req.user._id });
}

export async function writeChat(req, res) {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 500) throw new ApiError(400, 'Message must be 1 to 500 characters');
  const chat = await chatWith(req);
  await Message.create({ companyId: req.user.companyId, conversationId: chat._id, senderId: req.user._id, recipientId: req.params.driverId, text });
  res.status(201).json({ ok: true });
}

export async function profileRequests(req, res) {
  const { companyId, _id } = req.user;
  const [items, universities] = await Promise.all([
    ChangeRequest.find({ companyId, studentId: _id, type: { $ne: 'schedule' } }).sort('-createdAt').limit(5).populate('newUniversityId', 'name'),
    University.find({ companyId }).sort('name').select('name'),
  ]);
  res.json({ items, universities });
}

// The old details stay in use until the admin approves
export async function askProfileChange(req, res) {
  const { companyId, _id } = req.user;
  const { type, value } = req.body ?? {};
  const text = typeof value === 'string' ? value.trim() : '';
  if (!['address', 'university'].includes(type) || !text || text.length > 200) throw new ApiError(400, 'Fill in the new detail');
  if (type === 'university' && !(await University.exists({ _id: text, companyId }))) throw new ApiError(400, 'Choose a university');
  const key = { companyId, studentId: _id, type };
  if (await ChangeRequest.exists({ ...key, status: 'pending' })) throw new ApiError(429, 'Already waiting for the admin');
  await ChangeRequest.create({ ...key, [type === 'address' ? 'newAddress' : 'newUniversityId']: text });
  res.status(201).json({ ok: true });
}
