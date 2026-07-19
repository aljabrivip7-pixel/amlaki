// Derives "who paid, who hasn't" for a lease in a given period.
// Pure function — unit tested in tests/payment-status.test.ts.

import { dueDateFor, daysBetween, startOfDay, type Period } from './dates';

export const DUE_SOON_WINDOW_DAYS = 5;

export type LeasePeriodState = 'PAID' | 'PENDING_CHEQUE' | 'DUE_SOON' | 'LATE' | 'UPCOMING';

export interface LeaseLike {
  monthlyRentBaisa: number;
  rentDueDay: number; // 1–28
  /** When provided, periods whose due date precedes the lease start are not late. */
  startDate?: Date;
}

export interface PaymentLike {
  amountBaisa: number;
  status: string; // PAID | PENDING_CHEQUE | BOUNCED
  periodYear: number;
  periodMonth: number;
}

export interface LeasePeriodStatus {
  state: LeasePeriodState;
  dueDate: Date;
  /** > 0 only when state is LATE */
  daysLate: number;
  paidBaisa: number;
  remainingBaisa: number;
}

/**
 * Status of a lease for one rent period:
 *  - PAID: confirmed payments cover the monthly rent
 *  - PENDING_CHEQUE: not covered by cash, but pending cheque(s) would cover it
 *  - LATE: past the due date and not covered (daysLate > 0)
 *  - DUE_SOON: due within DUE_SOON_WINDOW_DAYS days
 *  - UPCOMING: due later this period
 * BOUNCED payments never count toward the rent.
 */
export function getLeasePeriodStatus(
  lease: LeaseLike,
  payments: PaymentLike[],
  period: Period,
  today: Date
): LeasePeriodStatus {
  const inPeriod = payments.filter(
    (p) => p.periodYear === period.year && p.periodMonth === period.month
  );
  const paidBaisa = inPeriod
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + p.amountBaisa, 0);
  const pendingBaisa = inPeriod
    .filter((p) => p.status === 'PENDING_CHEQUE')
    .reduce((sum, p) => sum + p.amountBaisa, 0);

  const dueDate = dueDateFor(period, lease.rentDueDay);
  const remainingBaisa = Math.max(0, lease.monthlyRentBaisa - paidBaisa);
  const base = { dueDate, paidBaisa, remainingBaisa };

  if (paidBaisa >= lease.monthlyRentBaisa) {
    return { state: 'PAID', daysLate: 0, ...base };
  }
  if (paidBaisa + pendingBaisa >= lease.monthlyRentBaisa) {
    return { state: 'PENDING_CHEQUE', daysLate: 0, ...base };
  }

  // A due day that falls before the lease even started is not "late" —
  // the first month's rent is due at move-in, not retroactively.
  if (lease.startDate && dueDate < startOfDay(lease.startDate)) {
    return { state: 'UPCOMING', daysLate: 0, ...base };
  }

  const daysUntilDue = daysBetween(startOfDay(today), dueDate);
  if (daysUntilDue < 0) {
    return { state: 'LATE', daysLate: -daysUntilDue, ...base };
  }
  if (daysUntilDue <= DUE_SOON_WINDOW_DAYS) {
    return { state: 'DUE_SOON', daysLate: 0, ...base };
  }
  return { state: 'UPCOMING', daysLate: 0, ...base };
}

export interface LeaseArrears {
  /** Unpaid rent across all past-due periods (capped lookback). */
  totalArrearsBaisa: number;
  /** Periods (oldest first) with unpaid rent whose due date has passed. */
  unpaidPeriods: Period[];
  /** Days since the OLDEST unpaid due date (0 when nothing is late). */
  daysLate: number;
}

const ARREARS_LOOKBACK_MONTHS = 12;

/**
 * Total unpaid rent for a lease across every period whose due date has
 * passed, from lease start (capped at 12 months back) to today.
 * BOUNCED and PENDING_CHEQUE payments do not count as collected.
 */
export function computeLeaseArrears(
  lease: LeaseLike & { startDate: Date; endDate: Date },
  payments: PaymentLike[],
  today: Date
): LeaseArrears {
  const day = startOfDay(today);
  const unpaidPeriods: Period[] = [];
  let total = 0;

  // Start from the later of: lease start period, lookback cap
  const cap = new Date(day);
  cap.setMonth(cap.getMonth() - ARREARS_LOOKBACK_MONTHS);
  const from = lease.startDate > cap ? lease.startDate : cap;

  const cursor = { year: from.getFullYear(), month: from.getMonth() + 1 };
  const last = { year: day.getFullYear(), month: day.getMonth() + 1 };

  while (cursor.year < last.year || (cursor.year === last.year && cursor.month <= last.month)) {
    const period: Period = { year: cursor.year, month: cursor.month };
    if (leaseCoversPeriod(lease, period)) {
      const dueDate = dueDateFor(period, lease.rentDueDay);
      if (dueDate < day && dueDate >= startOfDay(lease.startDate)) {
        const paid = payments
          .filter(
            (p) =>
              p.periodYear === period.year && p.periodMonth === period.month && p.status === 'PAID'
          )
          .reduce((s, p) => s + p.amountBaisa, 0);
        const remaining = lease.monthlyRentBaisa - paid;
        if (remaining > 0) {
          total += remaining;
          unpaidPeriods.push(period);
        }
      }
    }
    cursor.month += 1;
    if (cursor.month > 12) {
      cursor.month = 1;
      cursor.year += 1;
    }
  }

  const first = unpaidPeriods[0];
  const daysLate = first ? Math.max(0, daysBetween(dueDateFor(first, lease.rentDueDay), day)) : 0;
  return { totalArrearsBaisa: total, unpaidPeriods, daysLate };
}

/** Is the lease active during any part of the given period? */
export function leaseCoversPeriod(
  lease: { startDate: Date; endDate: Date },
  period: Period
): boolean {
  const periodStart = new Date(period.year, period.month - 1, 1);
  const periodEnd = new Date(period.year, period.month, 0, 23, 59, 59, 999);
  return lease.startDate <= periodEnd && lease.endDate >= periodStart;
}
