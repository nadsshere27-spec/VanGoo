// One trip on one date; keeps its own copy so later edits never change history
import mongoose from 'mongoose';
import { ref } from './fields.js';
import { DATE_PATTERN, TIME_PATTERN } from '../utils/time.js';

const time = { type: String, required: true, match: TIME_PATTERN };

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    tripId: ref('Trip'),
    date: { type: String, required: true, match: DATE_PATTERN },
    departureTime: time,
    endTime: time,
    vehicleId: ref('Vehicle', false),
    driverId: ref('User', false),
    capacity: { type: Number, required: true, min: 0 },
    seatsBooked: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['scheduled', 'cancelled', 'completed'], default: 'scheduled' },
  },
  { timestamps: true }
);

schema.index({ tripId: 1, date: 1 }, { unique: true });

export default mongoose.model('TripInstance', schema);
