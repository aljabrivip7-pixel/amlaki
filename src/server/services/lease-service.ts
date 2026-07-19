import type { z } from 'zod';
import { addDays } from '@/lib/dates';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { AppError, NotFoundError } from '../errors';
import { getStorageService } from '../storage';
import type { leaseSchema } from '../validation';

type LeaseInput = z.output<typeof leaseSchema>;

export async function getLease(ctx: OwnerContext, leaseId: string) {
  const lease = await db.lease.findFirst({
    where: { id: leaseId, ownerId: ctx.owner.id },
    include: {
      unit: { include: { building: true } },
      tenant: true,
      payments: { orderBy: { paidAt: 'desc' } }
    }
  });
  if (!lease) throw new NotFoundError();
  return lease;
}

export async function listActiveLeases(ctx: OwnerContext) {
  return db.lease.findMany({
    where: { ownerId: ctx.owner.id, status: 'ACTIVE' },
    include: {
      unit: { include: { building: { select: { id: true, name: true } } } },
      tenant: true,
      payments: true
    }
  });
}

export async function listExpiringLeases(ctx: OwnerContext, withinDays = 60) {
  const now = new Date();
  return db.lease.findMany({
    where: {
      ownerId: ctx.owner.id,
      status: 'ACTIVE',
      endDate: { gte: now, lte: addDays(now, withinDays) }
    },
    orderBy: { endDate: 'asc' },
    include: {
      unit: { include: { building: { select: { name: true } } } },
      tenant: true
    }
  });
}

export async function createLease(ctx: OwnerContext, data: LeaseInput, contract: File | null) {
  // Unit and tenant must both belong to this owner
  const unit = await db.unit.findFirst({
    where: { id: data.unitId, building: { ownerId: ctx.owner.id } },
    include: { leases: { where: { status: 'ACTIVE' } } }
  });
  if (!unit) throw new NotFoundError();
  if (unit.status === 'OCCUPIED' || unit.leases.length > 0) {
    throw new AppError('errors.unitOccupied');
  }
  const tenant = await db.tenant.findFirst({
    where: { id: data.tenantId, ownerId: ctx.owner.id }
  });
  if (!tenant) throw new NotFoundError();

  let contractKey: string | null = null;
  let contractName: string | null = null;
  if (contract && contract.size > 0) {
    const stored = await getStorageService().save(
      Buffer.from(await contract.arrayBuffer()),
      contract.name,
      `owners/${ctx.owner.id}/contracts`
    );
    contractKey = stored.key;
    contractName = stored.originalName;
  }

  const [lease] = await db.$transaction([
    db.lease.create({
      data: {
        ownerId: ctx.owner.id,
        unitId: unit.id,
        tenantId: tenant.id,
        startDate: data.startDate,
        endDate: data.endDate,
        monthlyRentBaisa: data.monthlyRent,
        rentDueDay: data.rentDueDay,
        securityDepositBaisa: data.securityDeposit ?? 0,
        status: 'ACTIVE',
        muniRegistered: data.muniRegistered,
        muniRegistrationNo: data.muniRegistrationNo ?? null,
        muniRegistrationDate: data.muniRegistrationDate ?? null,
        muniFeeBaisa: data.muniFee ?? null,
        contractPath: contractKey,
        contractName,
        notes: data.notes ?? null
      }
    }),
    db.unit.update({ where: { id: unit.id }, data: { status: 'OCCUPIED' } })
  ]);
  return lease;
}

/** Ending a lease frees the unit. mode TERMINATED = ended early. */
export async function endLease(ctx: OwnerContext, leaseId: string, mode: 'ENDED' | 'TERMINATED') {
  const lease = await db.lease.findFirst({
    where: { id: leaseId, ownerId: ctx.owner.id, status: 'ACTIVE' }
  });
  if (!lease) throw new NotFoundError();
  await db.$transaction([
    db.lease.update({
      where: { id: lease.id },
      data: { status: mode, endedAt: new Date() }
    }),
    db.unit.update({ where: { id: lease.unitId }, data: { status: 'VACANT' } })
  ]);
}
