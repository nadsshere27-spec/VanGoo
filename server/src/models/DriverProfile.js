// Driver contact details
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  { companyId: ref('Company'), userId: { ...ref('User'), unique: true }, contactNumber: text, photo: { data: { type: Buffer, select: false }, contentType: { type: String, select: false } } },
  { timestamps: true }
);

export default mongoose.model('DriverProfile', schema);
