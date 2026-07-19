// Derives "who paid, who hasn't" for a lease in a given period.
// Pure function — unit tested in tests/payment-status.test.ts.

import { dueDateFor, daysBetween, startOfDay, type Period } from './dates';

export const DUE_SOON_WINDOW_DAYS = 5;

export type LeasePeriodState = 'PAID' | 'PENDING_CHEQUE' | 'DUE_SOON' | 'LATE' | 'UPCOMING';

export interface LeaseLike {
  monthlyRentBaisa: number;
  rentDueDay: number; // 1–28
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

  const daysUntilDue = daysBetween(startOfDay(today), dueDate);
  if (daysUntilDue < 0) {
    return { state: 'LATE', daysLate: -daysUntilDue, ...base };
  }
  if (daysUntilDue <= DUE_SOON_WINDOW_DAYS) {
    return { state: 'DUE_SOON', daysLate: 0, ...base };
  }
  return { state: 'UPCOMING', daysLate: 0, ...base };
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
