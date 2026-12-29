// Repeating trip template; seat count comes from its vehicle
import mongoose from 'mongoose';
import { ref } from './fields.js';
import { TIME_PATTERN } from '../utils/time.js';

const time = { type: String, required: true, match: TIME_PATTERN };

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    routeId: ref('Route'),
    direction: { type: String, enum: ['to_university', 'from_university'], required: true },
    departureTime: time,
    endTime: {
      ...time,
      validate: {
        validator(value) {
          return value > this.departureTime;
        },
        message: 'End time must be after departure time',
      },
    },
    vehicleId: ref('Vehicle', false),
    driverId: ref('User', false),
    operatingDays: [{ type: Number, min: 0, max: 6 }], // 0 is Sunday
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Trip', schema);
