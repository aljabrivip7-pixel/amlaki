import type { z } from 'zod';
import { canAddUnit } from '@/lib/plan-limits';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { AppError, NotFoundError, PlanLimitError } from '../errors';
import type { unitSchema } from '../validation';

type UnitInput = z.output<typeof unitSchema>;

/** A unit reachable only through its owner's buildings. */
export async function findOwnedUnit(ctx: OwnerContext, unitId: string) {
  const unit = await db.unit.findFirst({
    where: { id: unitId, building: { ownerId: ctx.owner.id } },
    include: { building: true }
  });
  if (!unit) throw new NotFoundError();
  return unit;
}

export async function listVacantUnits(ctx: OwnerContext) {
  return db.unit.findMany({
    where: { building: { ownerId: ctx.owner.id }, status: 'VACANT' },
    orderBy: [{ buildingId: 'asc' }, { unitNumber: 'asc' }],
    include: { building: { select: { id: true, name: true } } }
  });
}

export async function getUnitDetail(ctx: OwnerContext, unitId: string) {
  const unit = await db.unit.findFirst({
    where: { id: unitId, building: { ownerId: ctx.owner.id } },
    include: {
      building: true,
      leases: {
        orderBy: { startDate: 'desc' },
        include: {
          tenant: true,
          payments: { orderBy: { paidAt: 'desc' } }
        }
      }
    }
  });
  if (!unit) throw new NotFoundError();
  const activeLease = unit.leases.find((l) => l.status === 'ACTIVE') ?? null;
  return { unit, activeLease };
}

export async function createUnit(ctx: OwnerContext, data: UnitInput) {
  // Building must belong to this owner — never trust a client-provided id
  const building = await db.building.findFirst({
    where: { id: data.buildingId, ownerId: ctx.owner.id }
  });
  if (!building) throw new NotFoundError();

  const count = await db.unit.count({ where: { building: { ownerId: ctx.owner.id } } });
  const plan = ctx.subscription.plan;
  if (!canAddUnit(plan, count)) {
    throw new PlanLimitError('units', plan.maxUnits ?? 0);
  }

  try {
    return await db.unit.create({
      data: {
        buildingId: building.id,
        unitNumber: data.unitNumber,
        floor: data.floor ?? null,
        type: data.type,
        monthlyRentBaisa: data.monthlyRent,
        electricityAccountNo: data.electricityAccountNo ?? null,
        waterAccountNo: data.waterAccountNo ?? null,
        notes: data.notes ?? null
      }
    });
  } catch (e) {
    if (typeof e === 'object' && e !== null && 'code' in e && e.code === 'P2002') {
      throw new AppError('errors.unitNumberTaken');
    }
    throw e;
  }
}

export async function updateUnit(ctx: OwnerContext, unitId: string, data: UnitInput) {
  const unit = await findOwnedUnit(ctx, unitId);
  // Moving a unit between buildings is not supported; ignore buildingId changes.
  try {
    return await db.unit.update({
      where: { id: unit.id },
      data: {
        unitNumber: data.unitNumber,
        floor: data.floor ?? null,
        type: data.type,
        monthlyRentBaisa: data.monthlyRent,
        electricityAccountNo: data.electricityAccountNo ?? null,
        waterAccountNo: data.waterAccountNo ?? null,
        notes: data.notes ?? null
      }
    });
  } catch (e) {
    if (typeof e === 'object' && e !== null && 'code' in e && e.code === 'P2002') {
      throw new AppError('errors.unitNumberTaken');
    }
    throw e;
  }
}

export async function deleteUnit(ctx: OwnerContext, unitId: string) {
  const unit = await db.unit.findFirst({
    where: { id: unitId, building: { ownerId: ctx.owner.id } },
    include: { _count: { select: { leases: true } } }
  });
  if (!unit) throw new NotFoundError();
  if (unit._count.leases > 0) throw new AppError('errors.unitHasLeases');
  await db.unit.delete({ where: { id: unit.id } });
}
