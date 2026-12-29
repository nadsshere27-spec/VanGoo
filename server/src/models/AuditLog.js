// Who changed what, with the old and new values
import mongoose from 'mongoose';
import { ref, text } from './fields.js';

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    actorId: ref('User'),
    action: text,
    entity: text,
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

schema.index({ companyId: 1, createdAt: -1 });

export default mongoose.model('AuditLog', schema);
