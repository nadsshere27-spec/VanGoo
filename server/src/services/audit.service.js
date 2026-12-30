// Records who created or changed something
import AuditLog from '../models/AuditLog.js';

export const audit = (actor, action, record, session, changes) =>
  AuditLog.create(
    [
      {
        companyId: actor.companyId,
        actorId: actor._id,
        action,
        entity: record.constructor.modelName,
        entityId: record._id,
        ...changes, // old and new values
      },
    ],
    { session }
  );
