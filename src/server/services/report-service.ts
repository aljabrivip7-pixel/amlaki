// Simple monthly summary per building: collected, outstanding, occupancy.
// No accounting jargon — just money in and money still owed.

import { dueDateFor, type Period } from '@/lib/dates';
import { leaseCoversPeriod } from '@/lib/payment-status';
import {
  monthsInRange,
  overlapDays,
  type DateRange,
  type Month
} from '@/lib/report-range';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { NotFoundError } from '../errors';

export interface BuildingReportRow {
  buildingId: string;
  buildingName: string;
  collectedBaisa: number;
  outstandingBaisa: number;
  occupied: number;
  totalUnits: number;
}

export async function getMonthlyReport(ctx: OwnerContext, period: Period) {
  const today = new Date();
  const monthStart = new Date(period.year, period.month - 1, 1);
  const monthEnd = new Date(period.year, period.month, 1);

  const buildings = await db.building.findMany({
    where: { ownerId: ctx.owner.id },
    orderBy: { createdAt: 'asc' },
    include: {
      units: {
        include: {
          leases: {
            include: { payments: true }
          }
        }
      }
    }
  });

  const rows: BuildingReportRow[] = buildings.map((building) => {
    let collected = 0;
    let outstanding = 0;
    let occupied = 0;

    for (const unit of building.units) {
      if (unit.status === 'OCCUPIED') occupied += 1;
      for (const lease of unit.leases) {
        // Collected: confirmed money received during the selected month
        for (const p of lease.payments) {
          if (p.status === 'PAID' && p.paidAt >= monthStart && p.paidAt < monthEnd) {
            collected += p.amountBaisa;
          }
        }
        // Outstanding: rent for this period not yet covered, once due
        if (lease.status === 'ACTIVE' && leaseCoversPeriod(lease, period)) {
          const due = dueDateFor(period, lease.rentDueDay);
          if (due <= today) {
            const paidForPeriod = lease.payments
              .filter(
                (p) =>
                  p.status === 'PAID' &&
                  p.periodYear === period.year &&
                  p.periodMonth === period.month
              )
              .reduce((s, p) => s + p.amountBaisa, 0);
            outstanding += Math.max(0, lease.monthlyRentBaisa - paidForPeriod);
          }
        }
      }
    }

    return {
      buildingId: building.id,
      buildingName: building.name,
      collectedBaisa: collected,
      outstandingBaisa: outstanding,
      occupied,
      totalUnits: building.units.length
    };
  });

  return {
    rows,
    totals: {
      collectedBaisa: rows.reduce((s, r) => s + r.collectedBaisa, 0),
      outstandingBaisa: rows.reduce((s, r) => s + r.outstandingBaisa, 0),
      occupied: rows.reduce((s, r) => s + r.occupied, 0),
      totalUnits: rows.reduce((s, r) => s + r.totalUnits, 0)
    }
  };
}

// ---------------------------------------------------------------------------
// Building selector + shared header
// ---------------------------------------------------------------------------

/** Owner-scoped building for a report; throws if it isn't theirs. */
export async function getReportBuilding(ctx: OwnerContext, buildingId: string) {
  const building = await db.building.findFirst({
    where: { id: buildingId, ownerId: ctx.owner.id },
    select: { id: true, name: true, wilayat: true }
  });
  if (!building) throw new NotFoundError();
  return building;
}

// ---------------------------------------------------------------------------
// Report A — maintenance report (per building)
// ---------------------------------------------------------------------------

export interface MaintenanceReportItem {
  ticketNumber: string;
  unitNumber: string | null;
  issueType: string;
  submittedAt: Date;
  completedAt: Date | null;
  costBaisa: number | null;
  costNotes: string | null;
}

export interface MaintenanceReport {
  total: number;
  byStatus: Record<string, number>;
  byIssueType: Record<string, number>;
  totalCostBaisa: number;
  avgCostBaisa: number;
  costByType: { issueType: string; count: number; totalCostBaisa: number }[];
  items: MaintenanceReportItem[];
  costPerMonth: { year: number; month: number; totalCostBaisa: number }[];
}

/**
 * Maintenance report for one building over a date range. A request belongs to
 * the period it was reported in (submittedAt); its cost counts in that period.
 */
export async function getMaintenanceReport(
  ctx: OwnerContext,
  buildingId: string,
  range: DateRange
): Promise<MaintenanceReport> {
  await getReportBuilding(ctx, buildingId);

  const requests = await db.maintenanceRequest.findMany({
    where: {
      ownerId: ctx.owner.id,
      buildingId,
      submittedAt: { gte: range.start, lte: range.end }
    },
    orderBy: { submittedAt: 'asc' },
    include: { unit: { select: { unitNumber: true } } }
  });

  const byStatus: Record<string, number> = {};
  const byIssueType: Record<string, number> = {};
  const costByTypeMap = new Map<string, { count: number; totalCostBaisa: number }>();
  let totalCostBaisa = 0;
  let withCost = 0;

  for (const r of requests) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    byIssueType[r.issueType] = (byIssueType[r.issueType] ?? 0) + 1;
    const bucket = costByTypeMap.get(r.issueType) ?? { count: 0, totalCostBaisa: 0 };
    bucket.count += 1;
    if (r.costBaisa !== null) {
      bucket.totalCostBaisa += r.costBaisa;
      totalCostBaisa += r.costBaisa;
      withCost += 1;
    }
    costByTypeMap.set(r.issueType, bucket);
  }

  const costByType = [...costByTypeMap.entries()]
    .map(([issueType, v]) => ({ issueType, ...v }))
    .sort((a, b) => b.totalCostBaisa - a.totalCostBaisa);

  const months = monthsInRange(range);
  const costPerMonth = months.map((m) => ({
    year: m.year,
    month: m.month,
    totalCostBaisa: requests
      .filter(
        (r) =>
          r.costBaisa !== null &&
          r.submittedAt.getFullYear() === m.year &&
          r.submittedAt.getMonth() + 1 === m.month
      )
      .reduce((s, r) => s + (r.costBaisa ?? 0), 0)
  }));

  return {
    total: requests.length,
    byStatus,
    byIssueType,
    totalCostBaisa,
    avgCostBaisa: withCost > 0 ? Math.round(totalCostBaisa / withCost) : 0,
    costByType,
    items: requests.map((r) => ({
      ticketNumber: r.ticketNumber,
      unitNumber: r.unit?.unitNumber ?? null,
      issueType: r.issueType,
      submittedAt: r.submittedAt,
      completedAt: r.completedAt,
      costBaisa: r.costBaisa,
      costNotes: r.costNotes
    })),
    costPerMonth
  };
}

// ---------------------------------------------------------------------------
// Report B — full building performance report (per building)
// ---------------------------------------------------------------------------

export interface RentMonthRow {
  year: number;
  month: number;
  billedBaisa: number;
  collectedBaisa: number;
  outstandingBaisa: number;
}

export interface UnitPerformanceRow {
  unitNumber: string;
  tenantName: string | null;
  leaseStatus: 'OCCUPIED' | 'VACANT';
  monthlyRentBaisa: number;
  paymentStatus: 'paid' | 'partial' | 'none' | 'na';
  maintenanceCount: number;
  maintenanceCostBaisa: number;
}

export interface BuildingPerformanceReport {
  occupancy: {
    totalUnits: number;
    occupied: number;
    vacant: number;
    occupancyRate: number; // 0–100
    vacancyDaysLost: number;
  };
  leasing: {
    newLeases: number;
    endedLeases: number;
    expiringNext60: number;
  };
  rent: {
    collectedBaisa: number;
    outstandingBaisa: number;
    collectionRate: number; // 0–100
    byMonth: RentMonthRow[];
  };
  maintenanceCostBaisa: number;
  netBaisa: number; // rent collected − maintenance cost
  units: UnitPerformanceRow[];
}

export async function getBuildingPerformanceReport(
  ctx: OwnerContext,
  buildingId: string,
  range: DateRange
): Promise<BuildingPerformanceReport> {
  await getReportBuilding(ctx, buildingId);

  const units = await db.unit.findMany({
    where: { buildingId, building: { ownerId: ctx.owner.id } },
    orderBy: { unitNumber: 'asc' },
    include: {
      leases: { include: { tenant: { select: { fullName: true } }, payments: true } }
    }
  });

  const months = monthsInRange(range);
  const maintenance = await getMaintenanceReport(ctx, buildingId, range);
  const maintByUnit = new Map<string, { count: number; cost: number }>();
  {
    const reqs = await db.maintenanceRequest.findMany({
      where: { ownerId: ctx.owner.id, buildingId, submittedAt: { gte: range.start, lte: range.end } },
      select: { unitId: true, costBaisa: true }
    });
    for (const r of reqs) {
      if (!r.unitId) continue;
      const b = maintByUnit.get(r.unitId) ?? { count: 0, cost: 0 };
      b.count += 1;
      b.cost += r.costBaisa ?? 0;
      maintByUnit.set(r.unitId, b);
    }
  }

  // Occupancy (current status) + vacancy days lost across the range.
  let occupied = 0;
  let vacancyDaysLost = 0;
  const rangeDayCount =
    Math.round((range.end.getTime() - range.start.getTime()) / 86_400_000) + 1;
  for (const unit of units) {
    if (unit.status === 'OCCUPIED') occupied += 1;
    // Days in range covered by ANY lease (occupied history), then invert.
    let coveredDays = 0;
    const covered = new Set<number>();
    for (const lease of unit.leases) {
      const days = overlapDays(range.start, range.end, lease.startDate, lease.endDate);
      if (days > 0) {
        // Mark covered day indices to avoid double-counting overlapping leases.
        const s = Math.max(range.start.getTime(), lease.startDate.getTime());
        const startIdx = Math.floor((s - range.start.getTime()) / 86_400_000);
        for (let i = 0; i < days; i++) covered.add(startIdx + i);
      }
    }
    coveredDays = covered.size;
    vacancyDaysLost += Math.max(0, rangeDayCount - coveredDays);
  }

  // Leasing activity.
  const buildingLeases = units.flatMap((u) => u.leases);
  const newLeases = buildingLeases.filter(
    (l) => l.startDate >= range.start && l.startDate <= range.end
  ).length;
  const endedLeases = buildingLeases.filter(
    (l) => l.status !== 'ACTIVE' && l.endedAt && l.endedAt >= range.start && l.endedAt <= range.end
  ).length;
  const in60 = new Date(range.end.getTime() + 60 * 86_400_000);
  const expiringNext60 = buildingLeases.filter(
    (l) => l.status === 'ACTIVE' && l.endDate >= range.end && l.endDate <= in60
  ).length;

  // Rent: bill each active-covering lease per month; collect by period.
  const byMonth: RentMonthRow[] = months.map((m: Month) => {
    let billed = 0;
    let collected = 0;
    for (const unit of units) {
      for (const lease of unit.leases) {
        if (leaseCoversPeriod(lease, m)) billed += lease.monthlyRentBaisa;
        for (const p of lease.payments) {
          if (p.status === 'PAID' && p.periodYear === m.year && p.periodMonth === m.month) {
            collected += p.amountBaisa;
          }
        }
      }
    }
    return {
      year: m.year,
      month: m.month,
      billedBaisa: billed,
      collectedBaisa: collected,
      outstandingBaisa: Math.max(0, billed - collected)
    };
  });
  const collectedBaisa = byMonth.reduce((s, r) => s + r.collectedBaisa, 0);
  const billedTotal = byMonth.reduce((s, r) => s + r.billedBaisa, 0);
  const outstandingBaisa = byMonth.reduce((s, r) => s + r.outstandingBaisa, 0);
  const collectionRate = billedTotal > 0 ? Math.round((collectedBaisa / billedTotal) * 100) : 100;

  // Unit-by-unit summary (payment status computed across the whole range).
  const unitRows: UnitPerformanceRow[] = units.map((unit) => {
    const activeLease = unit.leases.find((l) => l.status === 'ACTIVE');
    let billed = 0;
    let collected = 0;
    for (const m of months) {
      for (const lease of unit.leases) {
        if (leaseCoversPeriod(lease, m)) billed += lease.monthlyRentBaisa;
        for (const p of lease.payments) {
          if (p.status === 'PAID' && p.periodYear === m.year && p.periodMonth === m.month) {
            collected += p.amountBaisa;
          }
        }
      }
    }
    const paymentStatus: UnitPerformanceRow['paymentStatus'] =
      billed === 0 ? 'na' : collected >= billed ? 'paid' : collected > 0 ? 'partial' : 'none';
    const maint = maintByUnit.get(unit.id) ?? { count: 0, cost: 0 };
    return {
      unitNumber: unit.unitNumber,
      tenantName: activeLease?.tenant.fullName ?? null,
      leaseStatus: unit.status === 'OCCUPIED' ? 'OCCUPIED' : 'VACANT',
      monthlyRentBaisa: unit.monthlyRentBaisa,
      paymentStatus,
      maintenanceCount: maint.count,
      maintenanceCostBaisa: maint.cost
    };
  });

  return {
    occupancy: {
      totalUnits: units.length,
      occupied,
      vacant: units.length - occupied,
      occupancyRate: units.length > 0 ? Math.round((occupied / units.length) * 100) : 0,
      vacancyDaysLost
    },
    leasing: { newLeases, endedLeases, expiringNext60 },
    rent: { collectedBaisa, outstandingBaisa, collectionRate, byMonth },
    maintenanceCostBaisa: maintenance.totalCostBaisa,
    netBaisa: collectedBaisa - maintenance.totalCostBaisa,
    units: unitRows
  };
}
