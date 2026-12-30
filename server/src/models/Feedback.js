// A message from a student to the company admin
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  { companyId: ref('Company'), studentId: ref('User'), message: { ...text, maxlength: 500 }, isDone: { type: Boolean, default: false } },
  { timestamps: true }
);

export default mongoose.model('Feedback', schema);
