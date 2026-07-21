// Shared maintenance primitives: concurrency-safe ticket numbering, activity
// log writes, and the owner "new request" notification.

import type { Prisma, PrismaClient } from '@prisma/client';
import type { MaintenanceActivityType } from '@/lib/enums';
import { formatTicketNumber, ticketCounterKey } from '@/lib/maintenance';
import { db } from '../db';

type Tx = Prisma.TransactionClient | PrismaClient;

/**
 * Allocate the next ticket number for the given year using an atomic counter.
 * MUST run inside a transaction so the increment + insert are consistent and
 * two concurrent submissions never collide. The unique constraint on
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
 * Notify an owner's user of a new maintenance request. Best-effort; the
 * ticket id makes the dedupe key unique so it never double-fires.
 */
export async function notifyOwnerNewMaintenance(
  ownerUserId: string,
  requestId: string,
  params: { ticket: string; name: string }
): Promise<void> {
  try {
    await db.notification.create({
      data: {
        userId: ownerUserId,
        type: 'MAINTENANCE_NEW',
        dedupeKey: `MAINTENANCE:${requestId}`,
        params: JSON.stringify(params)
      }
    });
  } catch {
    // raced / duplicate — fine
  }
}
