// What happened to each student on a trip, with every status change
import mongoose from 'mongoose';
import { ref } from './fields.js';

const status = {
  type: String,
  enum: ['pending', 'picked_up', 'student_absent', 'unable_to_contact', 'issue_reported', 'dropped_off'],
  default: 'pending',
};

const change = new mongoose.Schema(
  { status, changedBy: ref('User'), changedAt: { type: Date, default: Date.now } },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    companyId: ref('Company'),
    tripInstanceId: ref('TripInstance'),
    studentId: ref('User'),
    status,
    note: {
      type: String,
      trim: true,
      required: function () {
        return this.status === 'issue_reported';
      },
    },
    history: [change],
    // Set only by the student
    confirmation: { type: String, enum: ['on_time', 'late', 'not_picked_up'] },
    confirmedAt: Date,
  },
  { timestamps: true }
);

schema.index({ tripInstanceId: 1, studentId: 1 }, { unique: true });

export default mongoose.model('PickupRecord', schema);
