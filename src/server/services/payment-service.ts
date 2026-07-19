import type { z } from 'zod';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { NotFoundError } from '../errors';
import type { paymentSchema } from '../validation';

type PaymentInput = z.output<typeof paymentSchema>;

export interface PaymentFilters {
  buildingId?: string;
  year?: number;
  month?: number;
  status?: string;
  method?: string;
}

export async function listPayments(ctx: OwnerContext, filters: PaymentFilters = {}) {
  return db.payment.findMany({
    where: {
      ownerId: ctx.owner.id,
      ...(filters.buildingId ? { lease: { unit: { buildingId: filters.buildingId } } } : {}),
      ...(filters.year ? { periodYear: filters.year } : {}),
      ...(filters.month ? { periodMonth: filters.month } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.method ? { method: filters.method } : {})
    },
    orderBy: { paidAt: 'desc' },
    take: 300,
    include: {
      lease: {
        include: {
          tenant: { select: { id: true, fullName: true } },
          unit: { include: { building: { select: { id: true, name: true } } } }
        }
      }
    }
  });
}

export async function recentPayments(ctx: OwnerContext, limit = 5) {
  return db.payment.findMany({
    where: { ownerId: ctx.owner.id, status: 'PAID' },
    orderBy: { paidAt: 'desc' },
    take: limit,
    include: {
      lease: {
        include: {
          tenant: { select: { fullName: true } },
          unit: { include: { building: { select: { name: true } } } }
        }
      }
    }
  });
}

/** Post-dated / pending cheques ordered by cheque date. */
export async function listCheques(ctx: OwnerContext, status?: string) {
  return db.payment.findMany({
    where: {
      ownerId: ctx.owner.id,
      method: 'CHEQUE',
      ...(status ? { status } : {})
    },
    orderBy: { chequeDate: 'asc' },
    include: {
      lease: {
        include: {
          tenant: { select: { id: true, fullName: true } },
          unit: { include: { building: { select: { name: true } } } }
        }
      }
    }
  });
}

export async function recordPayment(ctx: OwnerContext, data: PaymentInput) {
  // Lease ownership check — leaseId comes from the client
  const lease = await db.lease.findFirst({
    where: { id: data.leaseId, ownerId: ctx.owner.id }
  });
  if (!lease) throw new NotFoundError();

  // Cheques stay pending until the owner marks them cleared or bounced
  const status = data.method === 'CHEQUE' ? 'PENDING_CHEQUE' : 'PAID';

  return db.payment.create({
    data: {
      ownerId: ctx.owner.id,
      leaseId: lease.id,
      amountBaisa: data.amount,
      periodYear: data.periodYear,
      periodMonth: data.periodMonth,
      paidAt: data.paidAt,
      method: data.method,
      reference: data.reference ?? null,
      chequeBank: data.chequeBank ?? null,
      chequeNumber: data.chequeNumber ?? null,
      chequeDate: data.chequeDate ?? null,
      status,
      notes: data.notes ?? null
    }
  });
}

export async function setChequeStatus(
  ctx: OwnerContext,
  paymentId: string,
  outcome: 'PAID' | 'BOUNCED'
) {
  const payment = await db.payment.findFirst({
    where: { id: paymentId, ownerId: ctx.owner.id, method: 'CHEQUE' }
  });
  if (!payment) throw new NotFoundError();
  return db.payment.update({
    where: { id: payment.id },
    data: {
      status: outcome,
      // When a cheque clears, count it as collected on its cheque date
      ...(outcome === 'PAID' && payment.chequeDate ? { paidAt: payment.chequeDate } : {})
    }
  });
}

export async function deletePayment(ctx: OwnerContext, paymentId: string) {
  const payment = await db.payment.findFirst({
    where: { id: paymentId, ownerId: ctx.owner.id }
  });
  if (!payment) throw new NotFoundError();
  await db.payment.delete({ where: { id: payment.id } });
}
