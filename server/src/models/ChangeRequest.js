// A late schedule change, or a new address or university, waiting for the admin
import mongoose from 'mongoose';
import { direction, ref } from './fields.js';
import { DATE_PATTERN } from '../utils/time.js';

// Makes a field compulsory for one request type only
const when = (type) =>
  function () {
    return this.type === type;
  };

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    studentId: ref('User'),
    type: { type: String, enum: ['schedule', 'address', 'university'], required: true },
    date: { type: String, match: DATE_PATTERN, required: when('schedule') },
    direction: { ...direction, required: when('schedule') },
    requestedTripId: ref('Trip', false), // empty means no ride
    newAddress: { type: String, trim: true, required: when('address') },
    newUniversityId: ref('University', when('university')),
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'expired'], default: 'pending' },
    reason: { type: String, trim: true },
    decidedBy: ref('User', false),
    decidedAt: Date,
  },
  { timestamps: true }
);

// Only one pending request of the same kind
schema.index(
  { studentId: 1, type: 1, date: 1, direction: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);
schema.index({ companyId: 1, status: 1 });

export default mongoose.model('ChangeRequest', schema);
