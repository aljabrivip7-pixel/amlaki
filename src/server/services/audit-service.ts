import { db } from '../db';

export async function logAudit(
  actorUserId: string,
  action: string,
  targetType: string,
  targetId: string,
  meta: Record<string, unknown> = {}
): Promise<void> {
  await db.auditLog.create({
    data: { actorUserId, action, targetType, targetId, meta: JSON.stringify(meta) }
  });
}

export async function listAudit(limit = 200) {
  return db.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { actor: { select: { name: true, email: true } } }
  });
}
