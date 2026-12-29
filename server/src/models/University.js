// A campus where students are dropped and picked up
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  { companyId: ref('Company'), name: text, address: text, isActive: { type: Boolean, default: true } },
  { timestamps: true }
);

schema.index({ companyId: 1, name: 1 }, { unique: true });

export default mongoose.model('University', schema);
