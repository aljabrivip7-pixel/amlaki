// Shared maintenance primitives used by both the webhook ingestion path and
// the owner-facing service: concurrency-safe ticket numbering, activity-log
// writes, and owner notifications.

import type { Prisma, PrismaClient } from '@prisma/client';
import type { MaintenanceActivityType, NotificationType } from '@/lib/enums';
import { formatTicketNumber, ticketCounterKey } from '@/lib/maintenance';
import { db } from '../db';

type Tx = Prisma.TransactionClient | PrismaClient;

/**
 * Allocate the next ticket number for the given year using an atomic counter.
 * MUST run inside a transaction so the increment + ticket insert are consistent
 * and two concurrent webhook calls never collide. The unique constraint on
 * ticketNumber is the final backstop.
 */
export async function nextTicketNumber(tx: Tx, year = new Date().getFullYear()): Promise<string> {
  const counter = await tx.counter.upsert({
    where: { key: ticketCounterKey(year) },
    create: { key: ticketCounterKey(year), value: 1 },
    update: { value: { increment: 1 } }
  });
  return formatTicketNumber(year, counter.value);
}

export async function logMaintenanceActivity(
  tx: Tx,
  requestId: string,
  type: MaintenanceActivityType,
  params: Record<string, unknown> = {},
  actorUserId: string | null = null
): Promise<void> {
  await tx.maintenanceActivity.create({
    data: { requestId, type, params: JSON.stringify(params), actorUserId }
  });
}

/**
 * Create a maintenance notification for an owner's user, deduped so repeated
 * webhook ingestion / page loads never spam the bell. Best-effort.
 */
export async function notifyOwnerMaintenance(
  ownerId: string | null,
  type: Extract<NotificationType, 'MAINTENANCE_NEW' | 'MAINTENANCE_NEEDS_REVIEW'>,
  dedupeKey: string,
  params: Record<string, string | number>
): Promise<void> {
  if (!ownerId) return;
  const owner = await db.ownerProfile.findUnique({
    where: { id: ownerId },
    select: { userId: true }
  });
  if (!owner) return;
  const existing = await db.notification.findUnique({ where: { dedupeKey } });
  if (existing) return;
  try {
    await db.notification.create({
      data: { userId: owner.userId, type, dedupeKey, params: JSON.stringify(params) }
    });
  } catch {
    // raced with a concurrent insert — fine
  }
}
