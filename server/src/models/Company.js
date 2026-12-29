// A transport company with its schedule rules; its code starts every username
import mongoose from 'mongoose';
import { text } from './fields.js';
import { DATE_PATTERN, TIME_PATTERN } from '../utils/time.js';

const schema = new mongoose.Schema(
  {
    name: text,
    code: { ...text, unique: true, lowercase: true, match: /^[a-z0-9]{2,6}$/ },
    contactPhone: { type: String, trim: true },
    contactEmail: { type: String, trim: true, lowercase: true },
    timeZone: { type: String, default: 'Asia/Karachi' },
    cutoffTime: { type: String, default: '20:00', match: TIME_PATTERN }, // evening before
    operatingDays: { type: [{ type: Number, min: 0, max: 6 }], default: [1, 2, 3, 4, 5, 6] },
    holidays: [{ type: String, match: DATE_PATTERN }],
  },
  { timestamps: true }
);

export default mongoose.model('Company', schema);
