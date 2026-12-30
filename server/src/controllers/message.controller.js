// Admin inbox for student messages
import Feedback from '../models/Feedback.js';
import { ApiError } from '../utils/ApiError.js';

export async function listMessages(req, res) {
  const items = await Feedback.find({ companyId: req.user.companyId, isDone: false })
    .sort('-createdAt').populate('studentId', 'name username');
  res.json({ items });
}

export async function closeMessage(req, res) {
  const done = await Feedback.findOneAndUpdate({ _id: req.params.id, companyId: req.user.companyId }, { isDone: true });
  if (!done) throw new ApiError(404, 'Not found');
  res.json({ ok: true });
}
