// Request inbox for the admin, and sending a request for the student
import ChangeRequest from '../models/ChangeRequest.js';
import { createRequest, decideRequest } from '../services/request.service.js';
import { nextDates } from '../services/schedule.service.js';

export async function listRequests(req, res) {
  const { companyId } = req.user;
  await ChangeRequest.updateMany({ companyId, status: 'pending', date: { $lt: nextDates(1)[0] } }, { status: 'expired' });
  const items = await ChangeRequest.find({ companyId, status: 'pending' })
    .sort('date').populate('studentId', 'name').populate('requestedTripId', 'departureTime').populate('newUniversityId', 'name');
  res.json({ items });
}

export async function decide(req, res) {
  await decideRequest(req.user, req.params.id, req.body ?? {});
  res.json({ ok: true });
}

export async function askAdmin(req, res) {
  await createRequest(req.user, req.body ?? {});
  res.status(201).json({ ok: true });
}
