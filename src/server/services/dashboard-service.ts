// Owner dashboard aggregates — "who paid, who hasn't, what needs attention".

import { addDays, currentPeriod } from '@/lib/dates';
import {
  computeLeaseArrears,
  getLeasePeriodStatus,
  leaseCoversPeriod
} from '@/lib/payment-status';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { listActiveLeases } from './lease-service';
import { recentPayments } from './payment-service';

export interface AttentionItem {
  kind: 'LATE' | 'DUE_SOON' | 'PENDING_CHEQUE' | 'LEASE_EXPIRING';
  leaseId: string;
  unitId: string;
  unitNumber: string;
  buildingName: string;
  tenantName: string;
  tenantPhone: string;
  monthlyRentBaisa: number;
  amountBaisa: number;
  daysLate: number;
  date: Date | null; // due date / cheque date / lease end date
  periodYear: number;
  periodMonth: number;
}

const KIND_ORDER: Record<AttentionItem['kind'], number> = {
  LATE: 0,
  DUE_SOON: 1,
  PENDING_CHEQUE: 2,
  LEASE_EXPIRING: 3
};

export async function getOwnerDashboard(ctx: OwnerContext) {
  const today = new Date();
  const period = currentPeriod(today);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  const [leases, units, collected, recent, unreadNotifications] = await Promise.all([
    listActiveLeases(ctx),
    db.unit.groupBy({
      by: ['status'],
      where: { building: { ownerId: ctx.owner.id } },
      _count: { _all: true }
    }),
    db.payment.aggregate({
      where: {
        ownerId: ctx.owner.id,
        status: 'PAID',
        paidAt: { gte: monthStart, lt: monthEnd }
      },
      _sum: { amountBaisa: true }
    }),
    recentPayments(ctx, 5),
    db.notification.count({ where: { userId: ctx.user.id, readAt: null } })
  ]);

  const occupied = units.find((u) => u.status === 'OCCUPIED')?._count._all ?? 0;
  const vacant = units.find((u) => u.status === 'VACANT')?._count._all ?? 0;
  const totalUnits = occupied + vacant;

  let totalArrearsBaisa = 0;
  const attention: AttentionItem[] = [];
  const expiryCutoff = addDays(today, 60);

  for (const lease of leases) {
    const base = {
      leaseId: lease.id,
      unitId: lease.unitId,
      unitNumber: lease.unit.unitNumber,
      buildingName: lease.unit.building.name,
      tenantName: lease.tenant.fullName,
      tenantPhone: lease.tenant.phone,
      monthlyRentBaisa: lease.monthlyRentBaisa,
      periodYear: period.year,
      periodMonth: period.month
    };

    const arrears = computeLeaseArrears(lease, lease.payments, today);
    totalArrearsBaisa += arrears.totalArrearsBaisa;

    if (arrears.totalArrearsBaisa > 0) {
      attention.push({
        ...base,
        kind: 'LATE',
        amountBaisa: arrears.totalArrearsBaisa,
        daysLate: arrears.daysLate,
        date: null,
        periodYear: arrears.unpaidPeriods[0]?.year ?? period.year,
        periodMonth: arrears.unpaidPeriods[0]?.month ?? period.month
      });
    } else if (leaseCoversPeriod(lease, period)) {
      const status = getLeasePeriodStatus(lease, lease.payments, period, today);
      if (status.state === 'DUE_SOON') {
        attention.push({
          ...base,
          kind: 'DUE_SOON',
          amountBaisa: status.remainingBaisa,
          daysLate: 0,
          date: status.dueDate
        });
      }
    }

    if (lease.endDate <= expiryCutoff && lease.endDate >= today) {
      attention.push({
        ...base,
        kind: 'LEASE_EXPIRING',
        amountBaisa: 0,
        daysLate: 0,
        date: lease.endDate
      });
    }
  }

  // Pending cheques due within 7 days
  const chequesSoon = await db.payment.findMany({
    where: {
      ownerId: ctx.owner.id,
      status: 'PENDING_CHEQUE',
      chequeDate: { lte: addDays(today, 7) }
    },
    include: {
      lease: {
        include: {
          tenant: { select: { fullName: true, phone: true } },
          unit: { include: { building: { select: { name: true } } } }
        }
      }
    }
  });
  for (const cheque of chequesSoon) {
    attention.push({
      kind: 'PENDING_CHEQUE',
      leaseId: cheque.leaseId,
      unitId: cheque.lease.unitId,
      unitNumber: cheque.lease.unit.unitNumber,
      buildingName: cheque.lease.unit.building.name,
      tenantName: cheque.lease.tenant.fullName,
      tenantPhone: cheque.lease.tenant.phone,
      monthlyRentBaisa: cheque.lease.monthlyRentBaisa,
      amountBaisa: cheque.amountBaisa,
      daysLate: 0,
      date: cheque.chequeDate,
      periodYear: cheque.periodYear,
      periodMonth: cheque.periodMonth
    });
  }

  attention.sort((a, b) => {
    const k = KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
    if (k !== 0) return k;
    if (a.kind === 'LATE') return b.daysLate - a.daysLate;
    return (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0);
  });

  const expiringCount = leases.filter(
    (l) => l.endDate <= expiryCutoff && l.endDate >= today
  ).length;

  return {
    collectedThisMonthBaisa: collected._sum.amountBaisa ?? 0,
    totalArrearsBaisa,
    occupied,
    totalUnits,
    expiringCount,
    attention,
    recent,
    unreadNotifications
  };
}
