// A student's repeating week; an empty trip means no ride
import mongoose from 'mongoose';
import { ref } from './fields.js';

const day = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    morningTripId: ref('Trip', false),
    returnTripId: ref('Trip', false),
  },
  { _id: false }
);

const schema = new mongoose.Schema(
  { companyId: ref('Company'), studentId: { ...ref('User'), unique: true }, days: [day] },
  { timestamps: true }
);

export default mongoose.model('WeeklySchedule', schema);
