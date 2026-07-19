// Simple monthly summary per building: collected, outstanding, occupancy.
// No accounting jargon — just money in and money still owed.

import { dueDateFor, type Period } from '@/lib/dates';
import { leaseCoversPeriod } from '@/lib/payment-status';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';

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
