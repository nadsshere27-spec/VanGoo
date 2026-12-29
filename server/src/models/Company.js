import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]{2,6}$/,
    },
    contactPhone: { type: String, trim: true },
    contactEmail: { type: String, trim: true, lowercase: true },
    timeZone: { type: String, default: 'Asia/Karachi' },
  },
  { timestamps: true }
);

export default mongoose.model('Company', companySchema);
