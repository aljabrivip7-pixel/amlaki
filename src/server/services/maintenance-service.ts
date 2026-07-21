// Owner-facing maintenance operations. Every query is filtered by
// ctx.owner.id — tickets are attributed to an owner via their building, so
// tenant isolation is structural. Orphan tickets (ownerId null) are never
// visible here; they are surfaced only in the platform-admin review queue.

import type { Prisma } from '@prisma/client';
import {
  canTransitionMaintenance,
  MAINTENANCE_OPEN_STATUSES,
  MAINTENANCE_WAITING_STATUSES,
  type MaintenanceCostResponsibility,
  type MaintenanceLinkingStatus,
  type MaintenanceStatus
} from '@/lib/enums';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { AppError, NotFoundError } from '../errors';
import { logMaintenanceActivity } from './maintenance-core';

const PAGE_SIZE = 20;

// --- reads ----------------------------------------------------------------

export async function getMaintenanceCounts(ctx: OwnerContext) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const base = { ownerId: ctx.owner.id };

  const [newCount, inProgress, waiting, completedThisMonth, needsReview, open] = await Promise.all([
    db.maintenanceRequest.count({ where: { ...base, status: 'new' } }),
    db.maintenanceRequest.count({ where: { ...base, status: 'in_progress' } }),
    db.maintenanceRequest.count({ where: { ...base, status: { in: [...MAINTENANCE_WAITING_STATUSES] } } }),
    db.maintenanceRequest.count({
      where: { ...base, status: { in: ['completed', 'closed'] }, completedAt: { gte: monthStart } }
    }),
    db.maintenanceRequest.count({ where: { ...base, linkingStatus: { in: ['needs_review', 'unlinked'] } } }),
    db.maintenanceRequest.count({ where: { ...base, status: { in: [...MAINTENANCE_OPEN_STATUSES] } } })
  ]);

  return { newCount, inProgress, waiting, completedThisMonth, needsReview, open };
}

export interface MaintenanceFilters {
  search?: string;
  buildingId?: string;
  status?: MaintenanceStatus;
  linkingStatus?: MaintenanceLinkingStatus;
  issueType?: string;
  assignee?: string;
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
    ...(filters.linkingStatus ? { linkingStatus: filters.linkingStatus } : {}),
    ...(filters.issueType ? { issueType: filters.issueType } : {}),
    ...(filters.assignee ? { assigneeName: { contains: filters.assignee } } : {}),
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

/** Buildings + units for the manual-linking dialog (owner-scoped). */
export async function getManualLinkOptions(ctx: OwnerContext) {
  const buildings = await db.building.findMany({
    where: { ownerId: ctx.owner.id },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      units: {
        orderBy: { unitNumber: 'asc' },
        select: {
          id: true,
          unitNumber: true,
          leases: {
            where: { status: 'ACTIVE' },
            select: { id: true, tenant: { select: { id: true, fullName: true, phone: true } } }
          }
        }
      }
    }
  });
  return buildings;
}

// --- mutations (all require a writable subscription; ownership re-checked) --

async function requireOwnedRequest(ctx: OwnerContext, id: string) {
  const request = await db.maintenanceRequest.findFirst({
    where: { id, ownerId: ctx.owner.id }
  });
  if (!request) throw new NotFoundError();
  return request;
}

export async function changeMaintenanceStatus(
  ctx: OwnerContext,
  id: string,
  to: MaintenanceStatus,
  resolutionNotes?: string
) {
  const request = await requireOwnedRequest(ctx, id);
  const from = request.status as MaintenanceStatus;
  if (from === to) return;
  if (!canTransitionMaintenance(from, to)) {
    throw new AppError('maintenance.errors.invalidTransition');
  }
  await db.$transaction(async (tx) => {
    await tx.maintenanceRequest.update({
      where: { id },
      data: {
        status: to,
        ...(to === 'completed' ? { completedAt: new Date() } : {}),
        ...(to === 'closed' ? { closedAt: new Date() } : {}),
        ...(resolutionNotes ? { resolutionNotes } : {})
      }
    });
    await logMaintenanceActivity(tx, id, 'STATUS_CHANGED', { from, to }, ctx.user.id);
    if (to === 'completed') await logMaintenanceActivity(tx, id, 'COMPLETED', {}, ctx.user.id);
    if (to === 'closed') await logMaintenanceActivity(tx, id, 'CLOSED', {}, ctx.user.id);
    if (to === 'cancelled') await logMaintenanceActivity(tx, id, 'CANCELLED', {}, ctx.user.id);
  });
}

export async function assignMaintenance(ctx: OwnerContext, id: string, assigneeName: string) {
  const request = await requireOwnedRequest(ctx, id);
  await db.$transaction(async (tx) => {
    // Assigning from "new" advances the status to "assigned" when allowed.
    const advance = request.status === 'new' || request.status === 'under_review';
    await tx.maintenanceRequest.update({
      where: { id },
      data: { assigneeName, ...(advance ? { status: 'assigned' } : {}) }
    });
    await logMaintenanceActivity(tx, id, 'ASSIGNED', { assignee: assigneeName }, ctx.user.id);
    if (advance) {
      await logMaintenanceActivity(tx, id, 'STATUS_CHANGED', { from: request.status, to: 'assigned' }, ctx.user.id);
    }
  });
}

export async function scheduleMaintenanceAppointment(ctx: OwnerContext, id: string, appointmentAt: Date) {
  const request = await requireOwnedRequest(ctx, id);
  await db.$transaction(async (tx) => {
    const canAdvance = canTransitionMaintenance(request.status as MaintenanceStatus, 'appointment_scheduled');
    await tx.maintenanceRequest.update({
      where: { id },
      data: { appointmentAt, ...(canAdvance ? { status: 'appointment_scheduled' } : {}) }
    });
    await logMaintenanceActivity(tx, id, 'APPOINTMENT_SCHEDULED', { at: appointmentAt.toISOString() }, ctx.user.id);
    if (canAdvance) {
      await logMaintenanceActivity(
        tx,
        id,
        'STATUS_CHANGED',
        { from: request.status, to: 'appointment_scheduled' },
        ctx.user.id
      );
    }
  });
}

export async function addMaintenanceNote(ctx: OwnerContext, id: string, note: string) {
  const request = await requireOwnedRequest(ctx, id);
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const merged = request.internalNotes ? `${request.internalNotes}\n\n[${stamp}] ${note}` : `[${stamp}] ${note}`;
  await db.$transaction(async (tx) => {
    await tx.maintenanceRequest.update({ where: { id }, data: { internalNotes: merged } });
    await logMaintenanceActivity(tx, id, 'NOTE_ADDED', {}, ctx.user.id);
  });
}

export async function setMaintenanceCost(ctx: OwnerContext, id: string, costBaisa: number) {
  await requireOwnedRequest(ctx, id);
  await db.$transaction(async (tx) => {
    await tx.maintenanceRequest.update({ where: { id }, data: { costBaisa } });
    await logMaintenanceActivity(tx, id, 'COST_SET', { costBaisa }, ctx.user.id);
  });
}

export async function setMaintenanceCostResponsibility(
  ctx: OwnerContext,
  id: string,
  value: MaintenanceCostResponsibility
) {
  await requireOwnedRequest(ctx, id);
  await db.$transaction(async (tx) => {
    await tx.maintenanceRequest.update({ where: { id }, data: { costResponsibility: value } });
    await logMaintenanceActivity(tx, id, 'COST_RESPONSIBILITY_CHANGED', { value }, ctx.user.id);
  });
}

function recomputeLinkingStatus(
  buildingId: string | null,
  unitId: string | null,
  tenantId: string | null
): MaintenanceLinkingStatus {
  if (!buildingId && !unitId) return 'unlinked';
  if (buildingId && unitId && tenantId) return 'linked';
  if (buildingId && unitId) return 'partially_linked';
  return 'needs_review';
}

export interface ManualLinkInput {
  buildingId?: string | null;
  unitId?: string | null;
  tenantId?: string | null;
}

/**
 * Staff correction of the property links. Validates that every selected entity
 * belongs to this owner and that the unit belongs to the chosen building.
 * Records before/after values in the activity timeline.
 */
export async function manualLinkMaintenance(ctx: OwnerContext, id: string, input: ManualLinkInput) {
  const request = await requireOwnedRequest(ctx, id);

  let buildingId = input.buildingId ?? null;
  let unitId = input.unitId ?? null;
  let tenantId = input.tenantId ?? null;
  let leaseId: string | null = request.leaseId;

  if (buildingId) {
    const building = await db.building.findFirst({ where: { id: buildingId, ownerId: ctx.owner.id } });
    if (!building) throw new NotFoundError();
  }
  if (unitId) {
    if (!buildingId) throw new AppError('maintenance.errors.unitNeedsBuilding');
    const unit = await db.unit.findFirst({
      where: { id: unitId, buildingId, building: { ownerId: ctx.owner.id } }
    });
    if (!unit) throw new AppError('maintenance.errors.unitNotInBuilding');
  } else {
    leaseId = null;
  }
  if (tenantId) {
    const tenant = await db.tenant.findFirst({ where: { id: tenantId, ownerId: ctx.owner.id } });
    if (!tenant) throw new NotFoundError();
    // Attach the tenant's active lease on the linked unit, when one exists.
    if (unitId) {
      const lease = await db.lease.findFirst({
        where: { unitId, tenantId, status: 'ACTIVE' },
        select: { id: true }
      });
      leaseId = lease?.id ?? null;
    }
  } else {
    leaseId = null;
  }

  const linkingStatus = recomputeLinkingStatus(buildingId, unitId, tenantId);

  await db.$transaction(async (tx) => {
    await tx.maintenanceRequest.update({
      where: { id },
      data: { buildingId, unitId, tenantId, leaseId, linkingStatus }
    });
    await logMaintenanceActivity(
      tx,
      id,
      'LINK_CORRECTED',
      {
        before: { buildingId: request.buildingId, unitId: request.unitId, tenantId: request.tenantId },
        after: { buildingId, unitId, tenantId },
        linkingStatus
      },
      ctx.user.id
    );
  });
}
