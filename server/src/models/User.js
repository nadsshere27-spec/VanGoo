// One login for an admin, student or driver
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false }, // hidden unless asked for
    role: { type: String, enum: ['admin', 'student', 'driver'], required: true },
    status: { type: String, enum: ['active', 'suspended', 'inactive'], default: 'active' },
    mustChangePassword: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 }, // raising it ends all old sessions
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
