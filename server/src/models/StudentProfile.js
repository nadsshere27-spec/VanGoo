// Student details; login and account status stay in User
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    userId: { ...ref('User'), unique: true },
    universityId: ref('University'),
    contactNumber: text,
    email: { type: String, trim: true, lowercase: true },
    homeAddress: text,
    area: { type: String, trim: true }, // part of Sheikhupura, used to group vans
    landmark: { type: String, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('StudentProfile', schema);
