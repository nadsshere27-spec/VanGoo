// Home area to university area; each trip chooses the direction
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    name: text,
    homeArea: text,
    destinationArea: text,
    stops: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Route', schema);
