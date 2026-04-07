import { prisma } from "./db.js";

export async function writeAuditEvent({ clinicId, userId = null, eventType, entityType, entityId, metadata }) {
  await prisma.auditEvent.create({
    data: {
      clinicId,
      userId,
      eventType,
      entityType,
      entityId,
      metadataJson: metadata ? JSON.stringify(metadata) : null
    }
  });
}
