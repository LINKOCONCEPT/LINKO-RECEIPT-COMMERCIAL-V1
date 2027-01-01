import { prisma } from './prisma';

export async function audit(
  actorId: string,
  businessId: string,
  action: string,
  entityType: string,
  entityId: string,
  meta?: Record<string, unknown>,
) {
  await prisma.auditLog.create({
    data: {
      businessId,
      actorId,
      action,
      entityType,
      entityId,
      // meta dropped — schema has no meta field
    },
  });
}