// One chat between a student and a driver
import mongoose from 'mongoose';
import { ref } from './fields.js';

const schema = new mongoose.Schema(
  { companyId: ref('Company'), studentId: ref('User'), driverId: ref('User') },
  { timestamps: true }
);

schema.index({ studentId: 1, driverId: 1 }, { unique: true });

export default mongoose.model('Conversation', schema);
