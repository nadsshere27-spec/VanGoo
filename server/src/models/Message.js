// Plain text chat message, deleted by the database after 90 days
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    conversationId: ref('Conversation'),
    senderId: ref('User'),
    recipientId: ref('User'),
    text: { ...text, maxlength: 500 },
    isHidden: { type: Boolean, default: false },
    readAt: Date,
  },
  { timestamps: true }
);

schema.index({ conversationId: 1, createdAt: 1 });
schema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export default mongoose.model('Message', schema);
