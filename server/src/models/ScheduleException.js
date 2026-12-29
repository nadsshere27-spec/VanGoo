// Changes one date only; an empty trip means no ride
import mongoose from 'mongoose';
import { direction, ref } from './fields.js';
import { DATE_PATTERN } from '../utils/time.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    studentId: ref('User'),
    date: { type: String, required: true, match: DATE_PATTERN },
    direction,
    tripId: ref('Trip', false),
  },
  { timestamps: true }
);

schema.index({ studentId: 1, date: 1, direction: 1 }, { unique: true });

export default mongoose.model('ScheduleException', schema);
