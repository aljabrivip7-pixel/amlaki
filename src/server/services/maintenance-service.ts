// Maintenance operations. Owner reads/mutations are filtered by ctx.owner.id.
// Public creation is scoped by the owner resolved from the page slug — the
// building/unit are chosen from that owner's own list, so there is no ambiguity.

import type { Prisma } from '@prisma/client';
import {
  canTransitionMaintenance,
  MAINTENANCE_OPEN_STATUSES,
  MAINTENANCE_STATUS_TIMESTAMP,
  type MaintenanceStatus
} from '@/lib/enums';
import { normalizePhone } from '@/lib/phone';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { AppError, NotFoundError } from '../errors';
import { logMaintenanceActivity, nextTicketNumber, notifyOwnerNewMaintenance } from './maintenance-core';

const PAGE_SIZE = 20;

// --- owner reads ----------------------------------------------------------

export async function getMaintenanceCounts(ctx: OwnerContext) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const base = { ownerId: ctx.owner.id };

  const [newCount, inProgress, scheduled, completedThisMonth, open] = await Promise.all([
    db.maintenanceRequest.count({ where: { ...base, status: 'new' } }),
    db.maintenanceRequest.count({ where: { ...base, status: 'in_progress' } }),
    db.maintenanceRequest.count({ where: { ...base, status: 'scheduled' } }),
    db.maintenanceRequest.count({
      where: { ...base, status: 'completed', completedAt: { gte: monthStart } }
    }),
    db.maintenanceRequest.count({ where: { ...base, status: { in: [...MAINTENANCE_OPEN_STATUSES] } } })
  ]);

  // "Needs scheduling" = brand-new requests not yet actioned.
  return { newCount, inProgress, scheduled, completedThisMonth, needsScheduling: newCount, open };
}

export interface MaintenanceFilters {
  search?: string;
  buildingId?: string;
  status?: MaintenanceStatus;
  issueType?: string;
  from?: Date;
  to?: Date;
  sort?: 'newest' | 'oldest' | 'visit' | 'status' | 'building';
  page?: number;
}

export async function listMaintenance(ctx: OwnerContext, filters: MaintenanceFilters = {}) {
  const page = Math.max(1, filters.page ?? 1);
  const where: Prisma.MaintenanceRequestWhereInput = {
    ownerId: ctx.owner.id,
    ...(filters.buildingId ? { buildingId: filters.buildingId } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.issueType ? { issueType: filters.issueType } : {}),
    ...(filters.from || filters.to
      ? { submittedAt: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.to ? { lte: filters.to } : {}) } }
      : {}),
    ...(filters.search
      ? {
          OR: [
            { ticketNumber: { contains: filters.search } },
            { reporterName: { contains: filters.search } },
            { reporterPhoneRaw: { contains: filters.search } },
            { reporterPhoneNormalized: { contains: filters.search } }
          ]
        }
      : {})
  };

  const orderBy: Prisma.MaintenanceRequestOrderByWithRelationInput =
    filters.sort === 'oldest'
      ? { submittedAt: 'asc' }
      : filters.sort === 'visit'
        ? { preferredVisitTime: 'asc' }
        : filters.sort === 'status'
          ? { status: 'asc' }
          : filters.sort === 'building'
            ? { buildingId: 'asc' }
            : { submittedAt: 'desc' };

  const [rows, total] = await Promise.all([
    db.maintenanceRequest.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        building: { select: { id: true, name: true } },
        unit: { select: { id: true, unitNumber: true } }
      }
    }),
    db.maintenanceRequest.count({ where })
  ]);

  return { rows, total, page, pageSize: PAGE_SIZE, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getMaintenanceRequest(ctx: OwnerContext, id: string) {
  const request = await db.maintenanceRequest.findFirst({
    where: { id, ownerId: ctx.owner.id },
    include: {
      building: true,
      unit: { include: { building: { select: { id: true, name: true } } } },
      tenant: true,
      lease: true,
      activities: { orderBy: { createdAt: 'desc' } }
    }
  });
  if (!request) throw new NotFoundError();
  return request;
}

// --- owner mutations (writable subscription required by the action layer) --

async function requireOwnedRequest(ctx: OwnerContext, id: string) {
  const request = await db.maintenanceRequest.findFirst({ where: { id, ownerId: ctx.owner.id } });
  if (!request) throw new NotFoundError();
  return request;
}

export async function changeMaintenanceStatus(ctx: OwnerContext, id: string, to: MaintenanceStatus) {
  const request = await requireOwnedRequest(ctx, id);
  const from = request.status as MaintenanceStatus;
  if (from === to) return;
  if (!canTransitionMaintenance(from, to)) {
    throw new AppError('maintenance.errors.invalidTransition');
  }
  const tsField = MAINTENANCE_STATUS_TIMESTAMP[to];
  await db.$transaction(async (tx) => {
    await tx.maintenanceRequest.update({
      where: { id },
      data: {
        status: to,
        // Capture the timestamp for this status the first time it is reached.
        ...(tsField ? { [tsField]: new Date() } : {})
      }
    });
    await logMaintenanceActivity(tx, id, 'STATUS_CHANGED', { from, to }, ctx.user.id);
    if (to === 'completed') await logMaintenanceActivity(tx, id, 'COMPLETED', {}, ctx.user.id);
    if (to === 'cancelled') await logMaintenanceActivity(tx, id, 'CANCELLED', {}, ctx.user.id);
  });
}

export async function setMaintenanceCost(
  ctx: OwnerContext,
  id: string,
  costBaisa: number,
  costNotes: string | null
) {
  await requireOwnedRequest(ctx, id);
  await db.$transaction(async (tx) => {
    await tx.maintenanceRequest.update({ where: { id }, data: { costBaisa, costNotes } });
    await logMaintenanceActivity(tx, id, 'COST_SET', { costBaisa }, ctx.user.id);
  });
}

// --- public request page --------------------------------------------------

/** Resolve an owner (and writability) from the public slug. Null if unknown. */
export async function getOwnerBySlug(slug: string) {
  return db.ownerProfile.findUnique({
    where: { slug },
    include: {
      user: { select: { name: true } },
      subscription: { select: { status: true, endDate: true } }
    }
  });
}

/** Buildings + units for the public picker (this owner only). */
export async function getPublicBuildingsForOwner(ownerId: string) {
  return db.building.findMany({
    where: { ownerId },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      units: { orderBy: { unitNumber: 'asc' }, select: { id: true, unitNumber: true } }
    }
  });
}

export interface PublicRequestInput {
  ownerId: string;
  reporterName: string;
  reporterPhone: string;
  buildingId: string;
  unitId: string;
  issueType: string;
  issueDescription?: string;
  preferredVisitTime: string;
  photoKeys: string[];
}

export interface PublicRequestResult {
  ticketNumber: string;
}

/**
 * Create a maintenance request from the owner's public page. The building and
 * unit are validated to belong to the owner, and the unit's active-lease
 * tenant/lease is linked automatically (unambiguous, since the unit is known).
 */
export async function createPublicMaintenanceRequest(
  input: PublicRequestInput
): Promise<PublicRequestResult> {
  // Validate the unit belongs to this owner's building.
  const unit = await db.unit.findFirst({
    where: { id: input.unitId, buildingId: input.buildingId, building: { ownerId: input.ownerId } },
    select: { id: true, buildingId: true }
  });
  if (!unit) throw new NotFoundError();

  // Link the unit's active-lease tenant/lease, when present.
  const activeLease = await db.lease.findFirst({
    where: { unitId: unit.id, status: 'ACTIVE' },
    select: { id: true, tenantId: true }
  });

  const owner = await db.ownerProfile.findUnique({
    where: { id: input.ownerId },
    select: { userId: true }
  });
  if (!owner) throw new NotFoundError();

  const now = new Date();
  const created = await db.$transaction(async (tx) => {
    const ticketNumber = await nextTicketNumber(tx, now.getFullYear());
    const request = await tx.maintenanceRequest.create({
      data: {
        ticketNumber,
        source: 'public',
        ownerId: input.ownerId,
        reporterName: input.reporterName,
        reporterPhoneRaw: input.reporterPhone,
        reporterPhoneNormalized: normalizePhone(input.reporterPhone),
        buildingId: input.buildingId,
        unitId: unit.id,
        tenantId: activeLease?.tenantId ?? null,
        leaseId: activeLease?.id ?? null,
        issueType: input.issueType,
        issueDescription: input.issueDescription ?? null,
        preferredVisitTime: input.preferredVisitTime,
        status: 'new',
        photoUrls: JSON.stringify(input.photoKeys),
        primaryPhotoUrl: input.photoKeys[0] ?? null,
        submittedAt: now
      }
    });
    await logMaintenanceActivity(tx, request.id, 'RECEIVED', { source: 'public' });
    return request;
  });

  await notifyOwnerNewMaintenance(owner.userId, created.id, {
    ticket: created.ticketNumber,
    name: input.reporterName
  }).catch((e) => console.error('maintenance notification failed', e));

  return { ticketNumber: created.ticketNumber };
}
