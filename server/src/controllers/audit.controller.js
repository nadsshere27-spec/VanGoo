// The latest 100 changes of this company, newest first
import AuditLog from '../models/AuditLog.js';

export async function listAudit(req, res) {
  const items = await AuditLog.find({ companyId: req.user.companyId })
    .sort('-createdAt').limit(100).select('action entity createdAt actorId').populate('actorId', 'name');
  res.json({ items });
}
