// The screen turns event and data into English or Urdu text
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    recipientId: ref('User'),
    event: text,
    data: mongoose.Schema.Types.Mixed,
    deliveredAt: Date,
    readAt: Date,
  },
  { timestamps: true }
);

schema.index({ recipientId: 1, createdAt: -1 });

export default mongoose.model('Notification', schema);
