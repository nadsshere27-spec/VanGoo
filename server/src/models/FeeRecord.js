// Monthly fee status in PKR; no payment or bank details are stored
import mongoose from 'mongoose';
import { ref } from './fields.js';
import { DATE_PATTERN } from '../utils/time.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    studentId: ref('User'),
    period: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    amount: { type: Number, required: true, min: 0 },
    dueDate: { type: String, required: true, match: DATE_PATTERN },
    status: { type: String, enum: ['pending', 'paid', 'overdue'], default: 'pending' },
    updatedBy: ref('User'),
  },
  { timestamps: true }
);

schema.index({ studentId: 1, period: 1 }, { unique: true });

export default mongoose.model('FeeRecord', schema);
