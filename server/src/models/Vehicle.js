// A bus or van and its seats
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    plateNumber: { ...text, uppercase: true },
    type: { type: String, enum: ['bus', 'van'], required: true },
    seats: { type: Number, required: true, min: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

schema.index({ companyId: 1, plateNumber: 1 }, { unique: true });

export default mongoose.model('Vehicle', schema);
