// Google Forms → Amlaki maintenance ingestion. Resolves the building/unit/
// tenant/lease links conservatively (never a wrong auto-link), allocates a
// ticket number, creates the request, and records the automatic activity trail.
// All entity resolution is read-only and happens before the write transaction.

import type { Prisma } from '@prisma/client';
import type { MaintenanceLinkingStatus } from '@/lib/enums';
import {
  decideLinkingStatus,
  normalizeArabic,
  normalizeIssueType,
  parseBuildingOption,
  parseUnitOption,
  type LinkingSignals
} from '@/lib/maintenance';
import { normalizePhone } from '@/lib/phone';
import { db } from '../db';
import { logMaintenanceActivity, nextTicketNumber, notifyOwnerMaintenance } from './maintenance-core';

export interface IngestInput {
  externalSubmissionId: string;
  submittedAt: string | undefined;
  reporterName: string;
  reporterPhone: string;
  building: string;
  unit: string;
  issueType: string;
  issueDescription?: string;
  photoUrls: string[];
  preferredVisitTime: string;
  rawAnswers?: Record<string, unknown>;
}

export interface IngestResult {
  duplicate: boolean;
  ticketId: string;
  ticketNumber: string;
  linkingStatus: MaintenanceLinkingStatus;
}

interface ResolvedLinks {
  ownerId: string | null;
  buildingId: string | null;
  unitId: string | null;
  tenantId: string | null;
  leaseId: string | null;
  linkingStatus: MaintenanceLinkingStatus;
  notes: string[];
  signals: LinkingSignals;
}

/** Keep only well-formed https URLs (Google Drive links are https). */
function sanitizePhotoUrls(urls: string[]): string[] {
  const out: string[] = [];
  for (const raw of urls) {
    if (typeof raw !== 'string') continue;
    const value = raw.trim();
    if (!value) continue;
    try {
      const u = new URL(value);
      if (u.protocol === 'https:') out.push(value);
    } catch {
      // not a URL — skip
    }
  }
  return out;
}

async function resolveBuilding(
  submittedValue: string,
  notes: string[]
): Promise<{ id: string; ownerId: string } | null> {
  const parsed = parseBuildingOption(submittedValue);

  if (parsed.idCandidate) {
    const byId = await db.building.findUnique({
      where: { id: parsed.idCandidate },
      select: { id: true, ownerId: true }
    });
    if (byId) return byId;
    notes.push('BUILDING_ID_NOT_FOUND');
  }

  const target = normalizeArabic(parsed.nameLabel);
  if (!target) {
    notes.push('BUILDING_NAME_EMPTY');
    return null;
  }

  // Exact raw match first (the settings helper generates options from the exact
  // stored name, so this is the common path).
  const exact = await db.building.findMany({
    where: { name: parsed.nameLabel },
    select: { id: true, ownerId: true },
    take: 5
  });
  if (exact.length === 1) return exact[0]!;
  if (exact.length > 1) {
    notes.push('BUILDING_NAME_AMBIGUOUS');
    return null;
  }

  // Normalized fallback (handles alef/yaa variants), bounded to avoid a full scan.
  const longestWord = parsed.nameLabel
    .split(/\s+/)
    .sort((a, b) => b.length - a.length)[0];
  const candidates = await db.building.findMany({
    where: longestWord ? { name: { contains: longestWord } } : undefined,
    select: { id: true, ownerId: true, name: true },
    take: 50
  });
  const matches = candidates.filter((b) => normalizeArabic(b.name) === target);
  if (matches.length === 1) return { id: matches[0]!.id, ownerId: matches[0]!.ownerId };
  if (matches.length > 1) notes.push('BUILDING_NAME_AMBIGUOUS');
  else notes.push('BUILDING_NAME_NO_MATCH');
  return null;
}

async function resolveUnit(
  buildingId: string,
  submittedValue: string,
  notes: string[]
): Promise<{ id: string; needsReview: boolean } | null> {
  const parsed = parseUnitOption(submittedValue);

  if (parsed.idCandidate) {
    const byId = await db.unit.findUnique({
      where: { id: parsed.idCandidate },
      select: { id: true, buildingId: true }
    });
    if (byId) {
      if (byId.buildingId === buildingId) return { id: byId.id, needsReview: false };
      // A unit id that belongs to a different building must never be linked.
      notes.push('UNIT_BUILDING_MISMATCH');
      return { id: '', needsReview: true };
    }
    notes.push('UNIT_ID_NOT_FOUND');
  }

  const target = normalizeArabic(parsed.extractedNumber ?? parsed.unitLabel);
  if (!target) {
    notes.push('UNIT_VALUE_EMPTY');
    return null;
  }
  const units = await db.unit.findMany({
    where: { buildingId },
    select: { id: true, unitNumber: true },
    take: 500
  });
  const matches = units.filter((u) => normalizeArabic(u.unitNumber) === target);
  if (matches.length === 1) return { id: matches[0]!.id, needsReview: false };
  if (matches.length > 1) notes.push('UNIT_NUMBER_AMBIGUOUS');
  else notes.push('UNIT_NUMBER_NO_MATCH');
  return null;
}

async function resolveTenant(
  unitId: string,
  submittedAt: Date,
  reporterPhoneNormalized: string | null,
  notes: string[]
): Promise<{ tenantId: string | null; leaseId: string | null; phoneVerified: boolean; needsReview: boolean }> {
  const activeLeases = await db.lease.findMany({
    where: {
      unitId,
      status: 'ACTIVE',
      startDate: { lte: submittedAt },
      endDate: { gte: submittedAt }
    },
    select: { id: true, tenant: { select: { id: true, phone: true } } }
  });

  if (activeLeases.length > 1) {
    notes.push('CONFLICTING_ACTIVE_LEASES');
    return { tenantId: null, leaseId: null, phoneVerified: false, needsReview: true };
  }

  if (activeLeases.length === 1) {
    const lease = activeLeases[0]!;
    const storedPhone = normalizePhone(lease.tenant.phone);
    const phoneVerified =
      reporterPhoneNormalized !== null && storedPhone !== null && storedPhone === reporterPhoneNormalized;
    if (!phoneVerified) notes.push('PHONE_MISMATCH');
    // The active lease is treated as the authoritative current occupant.
    return { tenantId: lease.tenant.id, leaseId: lease.id, phoneVerified, needsReview: false };
  }

  // No active lease → only an exact normalized phone match may link a tenant.
  if (reporterPhoneNormalized) {
    const pastLeases = await db.lease.findMany({
      where: { unitId },
      select: { tenant: { select: { id: true, phone: true } } },
      take: 200
    });
    const uniqueTenants = new Map<string, string>(); // id → phone
    for (const l of pastLeases) uniqueTenants.set(l.tenant.id, l.tenant.phone);
    const phoneMatches = [...uniqueTenants.entries()].filter(
      ([, phone]) => normalizePhone(phone) === reporterPhoneNormalized
    );
    if (phoneMatches.length === 1) {
      return { tenantId: phoneMatches[0]![0], leaseId: null, phoneVerified: true, needsReview: false };
    }
  }
  notes.push('NO_TENANT_MATCH');
  return { tenantId: null, leaseId: null, phoneVerified: false, needsReview: false };
}

async function resolveLinks(input: IngestInput, submittedAt: Date): Promise<ResolvedLinks> {
  const notes: string[] = [];
  const reporterPhoneNormalized = normalizePhone(input.reporterPhone);

  const building = await resolveBuilding(input.building, notes);
  const ownerId = building?.ownerId ?? null;

  let unitId: string | null = null;
  let unitNeedsReview = false;
  if (building) {
    const unit = await resolveUnit(building.id, input.unit, notes);
    if (unit) {
      if (unit.needsReview) unitNeedsReview = true;
      else unitId = unit.id;
    }
  }

  let tenantId: string | null = null;
  let leaseId: string | null = null;
  let phoneVerified = false;
  let tenantNeedsReview = false;
  let leaseMatched = false;
  if (unitId) {
    const t = await resolveTenant(unitId, submittedAt, reporterPhoneNormalized, notes);
    tenantId = t.tenantId;
    leaseId = t.leaseId;
    phoneVerified = t.phoneVerified;
    tenantNeedsReview = t.needsReview;
    leaseMatched = t.leaseId !== null;
  }

  const signals: LinkingSignals = {
    buildingMatched: building !== null,
    unitMatched: unitId !== null,
    leaseMatched,
    tenantMatched: tenantId !== null,
    phoneVerified,
    needsReview: unitNeedsReview || tenantNeedsReview
  };
  const linkingStatus = decideLinkingStatus(signals);

  return {
    ownerId,
    buildingId: building?.id ?? null,
    unitId,
    tenantId,
    leaseId,
    linkingStatus,
    notes,
    signals
  };
}

/**
 * Idempotent ingestion. A repeated externalSubmissionId returns the existing
 * ticket without creating a second record.
 */
export async function ingestGoogleFormSubmission(input: IngestInput): Promise<IngestResult> {
  // Fast idempotency check before doing any resolution work.
  const existing = await db.maintenanceRequest.findUnique({
    where: { externalSubmissionId: input.externalSubmissionId },
    select: { id: true, ticketNumber: true, linkingStatus: true }
  });
  if (existing) {
    return {
      duplicate: true,
      ticketId: existing.id,
      ticketNumber: existing.ticketNumber,
      linkingStatus: existing.linkingStatus as MaintenanceLinkingStatus
    };
  }

  // submittedAt: validate, else fall back to server receipt time.
  let submittedAt = input.submittedAt ? new Date(input.submittedAt) : new Date(NaN);
  let submittedAtFallback = false;
  if (Number.isNaN(submittedAt.getTime())) {
    submittedAt = new Date();
    submittedAtFallback = true;
  }

  const links = await resolveLinks(input, submittedAt);
  const reporterPhoneNormalized = normalizePhone(input.reporterPhone);
  const photoUrls = sanitizePhotoUrls(input.photoUrls);
  const issueType = normalizeIssueType(input.issueType);

  try {
    const created = await db.$transaction(async (tx) => {
      const ticketNumber = await nextTicketNumber(tx, submittedAt.getFullYear());
      const request = await tx.maintenanceRequest.create({
        data: {
          ticketNumber,
          source: 'google_forms',
          externalSubmissionId: input.externalSubmissionId,
          ownerId: links.ownerId,
          reporterName: input.reporterName,
          reporterPhoneRaw: input.reporterPhone,
          reporterPhoneNormalized,
          buildingId: links.buildingId,
          unitId: links.unitId,
          tenantId: links.tenantId,
          leaseId: links.leaseId,
          submittedBuildingValue: input.building,
          submittedUnitValue: input.unit,
          issueType,
          issueTypeOriginal: input.issueType,
          issueDescription: input.issueDescription ?? null,
          preferredVisitTime: input.preferredVisitTime,
          status: 'new',
          priority: 'normal',
          linkingStatus: links.linkingStatus,
          linkingNotes: links.notes.length ? JSON.stringify(links.notes) : null,
          photoUrls: JSON.stringify(photoUrls),
          primaryPhotoUrl: photoUrls[0] ?? null,
          submittedAt,
          rawSubmissionPayload: input.rawAnswers ? JSON.stringify(input.rawAnswers).slice(0, 8000) : null
        }
      });

      await logMaintenanceActivity(tx, request.id, 'RECEIVED', {
        source: 'google_forms',
        submittedAtFallback
      });
      if (links.buildingId) await logMaintenanceActivity(tx, request.id, 'BUILDING_LINKED_AUTO', {});
      if (links.unitId) await logMaintenanceActivity(tx, request.id, 'UNIT_LINKED_AUTO', {});
      if (links.tenantId) await logMaintenanceActivity(tx, request.id, 'TENANT_LINKED_AUTO', {});
      if (links.linkingStatus !== 'linked') {
        await logMaintenanceActivity(tx, request.id, 'AUTO_LINK_FAILED', {
          linkingStatus: links.linkingStatus,
          notes: links.notes
        });
      }
      return request;
    });

    // Notify the owner (best-effort, outside the transaction).
    await notifyOwnerMaintenance(
      links.ownerId,
      links.linkingStatus === 'needs_review' || links.linkingStatus === 'unlinked'
        ? 'MAINTENANCE_NEEDS_REVIEW'
        : 'MAINTENANCE_NEW',
      `MAINTENANCE:${created.id}`,
      { ticket: created.ticketNumber, name: input.reporterName }
    ).catch((e) => console.error('maintenance notification failed', e));

    return {
      duplicate: false,
      ticketId: created.id,
      ticketNumber: created.ticketNumber,
      linkingStatus: links.linkingStatus
    };
  } catch (e) {
    // Unique-constraint race on externalSubmissionId → idempotent success.
    if (typeof e === 'object' && e !== null && 'code' in e && (e as Prisma.PrismaClientKnownRequestError).code === 'P2002') {
      const dup = await db.maintenanceRequest.findUnique({
        where: { externalSubmissionId: input.externalSubmissionId },
        select: { id: true, ticketNumber: true, linkingStatus: true }
      });
      if (dup) {
        return {
          duplicate: true,
          ticketId: dup.id,
          ticketNumber: dup.ticketNumber,
          linkingStatus: dup.linkingStatus as MaintenanceLinkingStatus
        };
      }
    }
    throw e;
  }
}
