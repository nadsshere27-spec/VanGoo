// Admin setup: universities, vehicles, students and drivers
import mongoose from 'mongoose';
import Company from '../models/Company.js';
import DriverProfile from '../models/DriverProfile.js';
import FeeRecord from '../models/FeeRecord.js';
import StudentProfile from '../models/StudentProfile.js';
import University from '../models/University.js';
import User from '../models/User.js';
import { audit } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ensureMonthlyFees, withStatus } from '../services/fee.service.js';
import { DATE_PATTERN } from '../utils/time.js';
import { hashPassword } from '../utils/password.js';
import { buildUsername } from '../utils/username.js';

// Lists only the admin's own company records
export const list = (Model, populate) => async (req, res) => {
  const query = Model.find({ companyId: req.user.companyId });
  // Universities and vehicles have no linked user, so populate only when asked
  if (populate) query.populate(populate, 'name username status');
  res.json({ items: await query });
};

// Saves only the allowed fields; the company always comes from the session
export const create = (Model, fields) => async (req, res) => {
  const data = Object.fromEntries(fields.map((field) => [field, req.body?.[field]]));
  const item = await Model.create({ ...data, companyId: req.user.companyId });
  await audit(req.user, 'create', item);
  res.status(201).json({ item });
};

// Picks only the allowed fields that were actually sent
const pick = (body, fields) =>
  Object.fromEntries(fields.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]]));
const valuesOf = (doc, data) => Object.fromEntries(Object.keys(data).map((f) => [f, doc[f]]));

// Finds a record only inside the admin's own company
async function findOwn(Model, req) {
  const item = await Model.findOne({ _id: req.params.id, companyId: req.user.companyId });
  if (!item) throw new ApiError(404, 'Not found');
  return item;
}

// Edits a university or vehicle, including switching it on or off
export const update = (Model, fields) => async (req, res) => {
  const item = await findOwn(Model, req);
  const data = pick(req.body, [...fields, 'isActive']);
  const before = valuesOf(item, data);
  item.set(data);
  await item.save();
  await audit(req.user, 'update', item, undefined, { before, after: data });
  res.json({ item });
};

// Deletes only a record that nothing else uses
export const remove = (Model, UsedBy, field) => async (req, res) => {
  const item = await findOwn(Model, req);
  if (await UsedBy.exists({ [field]: item._id })) throw new ApiError(409, 'This is in use');
  await item.deleteOne();
  await audit(req.user, 'delete', item);
  res.status(204).end();
};

// Edits a student or driver; can also deactivate the login or reset its password
export const updateAccount = (Profile, fields) => async (req, res) => {
  const profile = await findOwn(Profile, req);
  const user = await User.findOne({ _id: profile.userId, companyId: req.user.companyId });
  const { name, isActive, password } = req.body ?? {};
  const data = pick(req.body, fields);
  const before = { ...valuesOf(profile, data), name: user.name, status: user.status };
  profile.set(data);
  if (name !== undefined) user.name = name;
  if (typeof isActive === 'boolean') user.status = isActive ? 'active' : 'inactive';
  if (password !== undefined) {
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
      throw new ApiError(400, 'Password must be 8 to 72 characters');
    }
    user.passwordHash = await hashPassword(password);
    user.mustChangePassword = true;
    user.tokenVersion += 1; // ends the old sessions
  }
  const after = { ...data, name: user.name, status: user.status };
  await mongoose.connection.transaction(async (session) => {
    await profile.save({ session });
    await user.save({ session });
    await audit(req.user, password ? 'password-reset' : 'update', user, session, { before, after });
  });
  res.json({ ok: true });
};

// Adds this month's records first, then lists them with overdue marked
export async function listFees(req, res) {
  await ensureMonthlyFees(req.user.companyId);
  const items = await FeeRecord.find({ companyId: req.user.companyId });
  res.json({ items: items.map(withStatus) });
}

// A new month's fee for one of the company's students
export async function createFee(req, res) {
  const { studentId, amount, dueDate } = req.body ?? {};
  const student = await StudentProfile.exists({ userId: studentId, companyId: req.user.companyId });
  if (!student || !String(amount ?? '').trim() || !(Number(amount) >= 0) || !DATE_PATTERN.test(dueDate)) {
    throw new ApiError(400, 'Choose a student, amount and due date');
  }
  const item = await FeeRecord.create({
    companyId: req.user.companyId, studentId, amount, dueDate, period: dueDate.slice(0, 7), updatedBy: req.user._id,
  });
  await audit(req.user, 'create', item);
  res.status(201).json({ item });
}

// Corrects a fee; the old and new values stay in the audit log
export async function updateFee(req, res) {
  const item = await findOwn(FeeRecord, req);
  const data = pick(req.body, ['amount', 'status']);
  if (data.amount !== undefined && (!String(data.amount).trim() || !(Number(data.amount) >= 0))) {
    throw new ApiError(400, 'Enter a valid amount');
  }
  const before = valuesOf(item, data);
  item.set({ ...data, updatedBy: req.user._id });
  await item.save();
  await audit(req.user, 'update', item, undefined, { before, after: data });
  res.json({ item });
}

// Creates the login and the profile together, or neither
async function createAccount(req, res, role, Profile, details, extra) {
  const { name, username, password } = req.body ?? {};
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new ApiError(400, 'Password must be 8 to 72 characters');
  }

  const company = await Company.findById(req.user.companyId);
  let fullUsername;
  try {
    fullUsername = buildUsername(company.code, username);
  } catch (err) {
    throw new ApiError(400, err.message);
  }

  const passwordHash = await hashPassword(password);
  const companyId = company._id;

  await mongoose.connection.transaction(async (session) => {
    const [user] = await User.create([{ companyId, name, username: fullUsername, passwordHash, role }], {
      session,
    });
    await Profile.create([{ ...details, companyId, userId: user._id }], { session });
    await audit(req.user, 'create', user, session);
    await extra?.(user, session);
  });

  res.status(201).json({ username: fullUsername });
}

export async function createStudent(req, res) {
  const { universityId, contactNumber, email, homeAddress, area, landmark } = req.body ?? {};
  if (!(await University.exists({ _id: universityId, companyId: req.user.companyId, isActive: true }))) {
    throw new ApiError(400, 'Choose a university');
  }
  const details = { universityId, contactNumber, email, homeAddress, area, landmark };
  const { feeAmount, dueDate } = req.body;
  const amount = Number(feeAmount);
  if (!String(feeAmount ?? '').trim() || !(amount >= 0) || !DATE_PATTERN.test(dueDate)) {
    throw new ApiError(400, 'Enter the fee amount and due date');
  }
  // The first fee is saved with the account, so neither can exist without the other
  await createAccount(req, res, 'student', StudentProfile, details, async (user, session) => {
    const record = {
      companyId: user.companyId, studentId: user._id, period: dueDate.slice(0, 7),
      amount, dueDate, updatedBy: req.user._id,
    };
    const [fee] = await FeeRecord.create([record], { session });
    await audit(req.user, 'create', fee, session);
  });
}

export const createDriver = (req, res) =>
  createAccount(req, res, 'driver', DriverProfile, { contactNumber: req.body?.contactNumber });
