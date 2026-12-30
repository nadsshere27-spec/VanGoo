// Monthly fees: due on the 10th, never suspends anyone
import FeeRecord from '../models/FeeRecord.js';
import User from '../models/User.js';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' }); // YYYY-MM-DD

// Creates this month's record for each active student, using their latest amount
export async function ensureMonthlyFees(companyId) {
  const period = today().slice(0, 7);
  const active = await User.find({ companyId, role: 'student', status: 'active' }).distinct('_id');
  const records = await FeeRecord.find({ companyId, studentId: { $in: active } }).sort({ period: -1 });
  const latest = new Map();
  records.forEach((f) => latest.has(String(f.studentId)) || latest.set(String(f.studentId), f));
  const due = [...latest.values()].filter((f) => f.period < period);
  if (!due.length) return;
  // Upsert, so two requests at the same moment cannot create a duplicate
  await FeeRecord.bulkWrite(due.map((f) => ({
    updateOne: {
      filter: { studentId: f.studentId, period },
      update: { $setOnInsert: { companyId, amount: f.amount, dueDate: `${period}-10`, status: 'pending' } },
      upsert: true,
    },
  })));
}

// An unpaid fee past its due date is shown as overdue
export const withStatus = (fee) => ({
  ...fee.toObject(),
  status: fee.status !== 'paid' && fee.dueDate < today() ? 'overdue' : fee.status,
});
