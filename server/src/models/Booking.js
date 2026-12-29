// One seat for one student on one trip and date
import mongoose from 'mongoose';
import { direction, ref } from './fields.js';
import { DATE_PATTERN } from '../utils/time.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    studentId: ref('User'),
    tripInstanceId: ref('TripInstance'),
    date: { type: String, required: true, match: DATE_PATTERN },
    direction,
    status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
  },
  { timestamps: true }
);

// Blocks a second active booking for the same date and direction
schema.index(
  { companyId: 1, studentId: 1, date: 1, direction: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);
schema.index({ tripInstanceId: 1, status: 1 });

export default mongoose.model('Booking', schema);
