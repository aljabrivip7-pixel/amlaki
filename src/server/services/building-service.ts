// Every query filters by ctx.owner.id — tenant isolation is structural.

import type { z } from 'zod';
import { canAddBuilding } from '@/lib/plan-limits';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { AppError, NotFoundError, PlanLimitError } from '../errors';
import type { buildingSchema } from '../validation';

type BuildingInput = z.output<typeof buildingSchema>;

export async function listBuildings(ctx: OwnerContext) {
  const buildings = await db.building.findMany({
    where: { ownerId: ctx.owner.id },
    orderBy: { createdAt: 'asc' },
    include: { units: { select: { id: true, status: true } } }
  });
  return buildings.map((b) => ({
    ...b,
    totalUnits: b.units.length,
    occupiedUnits: b.units.filter((u) => u.status === 'OCCUPIED').length
  }));
}

export async function getBuilding(ctx: OwnerContext, id: string) {
  const building = await db.building.findFirst({
    where: { id, ownerId: ctx.owner.id },
    include: {
      units: {
        orderBy: [{ floor: 'asc' }, { unitNumber: 'asc' }],
        include: {
          leases: {
            where: { status: 'ACTIVE' },
            include: { tenant: true, payments: true }
          }
        }
      }
    }
  });
  if (!building) throw new NotFoundError();
  return building;
}

export async function createBuilding(ctx: OwnerContext, data: BuildingInput) {
  const count = await db.building.count({ where: { ownerId: ctx.owner.id } });
  const plan = ctx.subscription.plan;
  if (!canAddBuilding(plan, count)) {
    throw new PlanLimitError('buildings', plan.maxBuildings ?? 0);
  }
  return db.building.create({
    data: {
      ownerId: ctx.owner.id,
      name: data.name,
      wilayat: data.wilayat,
      address: data.address ?? null,
      floors: data.floors ?? null,
      type: data.type,
      notes: data.notes ?? null
    }
  });
}

export async function updateBuilding(ctx: OwnerContext, id: string, data: BuildingInput) {
  const existing = await db.building.findFirst({ where: { id, ownerId: ctx.owner.id } });
  if (!existing) throw new NotFoundError();
  return db.building.update({
    where: { id: existing.id },
    data: {
      name: data.name,
      wilayat: data.wilayat,
      address: data.address ?? null,
      floors: data.floors ?? null,
      type: data.type,
      notes: data.notes ?? null
    }
  });
}

export async function deleteBuilding(ctx: OwnerContext, id: string) {
  const existing = await db.building.findFirst({
    where: { id, ownerId: ctx.owner.id },
    include: { _count: { select: { units: true } } }
  });
  if (!existing) throw new NotFoundError();
  if (existing._count.units > 0) throw new AppError('errors.buildingHasUnits');
  await db.building.delete({ where: { id: existing.id } });
}
