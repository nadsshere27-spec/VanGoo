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

// Switches a record on or off; only inside the admin's own company
export const setActive = (Model) => async (req, res) => {
  const { isActive } = req.body ?? {};
  if (typeof isActive !== 'boolean') throw new ApiError(400, 'Choose active or inactive');
  const item = await Model.findOneAndUpdate(
    { _id: req.params.id, companyId: req.user.companyId },
    { isActive },
    { returnDocument: 'after' }
  );
  if (!item) throw new ApiError(404, 'Not found');
  await audit(req.user, isActive ? 'activate' : 'deactivate', item);
  res.json({ item });
};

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
  const { universityId, contactNumber, email, homeAddress, landmark } = req.body ?? {};
  if (!(await University.exists({ _id: universityId, companyId: req.user.companyId, isActive: true }))) {
    throw new ApiError(400, 'Choose a university');
  }
  const details = { universityId, contactNumber, email, homeAddress, landmark };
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
