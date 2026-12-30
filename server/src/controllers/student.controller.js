// What a student may see: only their own profile and fees
import FeeRecord from '../models/FeeRecord.js';
import StudentProfile from '../models/StudentProfile.js';
import { ensureMonthlyFees, withStatus } from '../services/fee.service.js';

export async function profile(req, res) {
  const { companyId, _id } = req.user;
  await ensureMonthlyFees(companyId);
  const details = await StudentProfile.findOne({ companyId, userId: _id }).populate('universityId', 'name');
  const fees = await FeeRecord.find({ companyId, studentId: _id }).sort({ period: -1 });
  res.json({ details, fees: fees.map(withStatus) });
}
