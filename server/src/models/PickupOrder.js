// Students of a trip in the pickup order set by the admin
import mongoose from 'mongoose';
import { ref } from './fields.js';

const stop = new mongoose.Schema(
  { studentId: ref('User'), needsPosition: { type: Boolean, default: true } },
  { _id: false }
);

const schema = new mongoose.Schema(
  { companyId: ref('Company'), tripId: { ...ref('Trip'), unique: true }, stops: [stop] },
  { timestamps: true }
);

export default mongoose.model('PickupOrder', schema);
