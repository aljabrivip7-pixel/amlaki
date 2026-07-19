import { describe, expect, it } from 'vitest';
import {
  computeLeaseArrears,
  getLeasePeriodStatus,
  leaseCoversPeriod,
  type PaymentLike
} from '@/lib/payment-status';

const lease = { monthlyRentBaisa: 200_000, rentDueDay: 10 };
const period = { year: 2026, month: 7 };

function paid(amount: number, status = 'PAID'): PaymentLike {
  return { amountBaisa: amount, status, periodYear: 2026, periodMonth: 7 };
}

describe('getLeasePeriodStatus', () => {
  it('is PAID when confirmed payments cover the rent', () => {
    const s = getLeasePeriodStatus(lease, [paid(200_000)], period, new Date(2026, 6, 20));
    expect(s.state).toBe('PAID');
    expect(s.remainingBaisa).toBe(0);
  });

  it('accumulates partial payments', () => {
    const s = getLeasePeriodStatus(
      lease,
      [paid(100_000), paid(100_000)],
      period,
      new Date(2026, 6, 20)
    );
    expect(s.state).toBe('PAID');
  });

  it('is LATE with days late when past due and unpaid', () => {
    const s = getLeasePeriodStatus(lease, [], period, new Date(2026, 6, 25));
    expect(s.state).toBe('LATE');
    expect(s.daysLate).toBe(15);
    expect(s.remainingBaisa).toBe(200_000);
  });

  it('is DUE_SOON within 5 days of the due day', () => {
    const s = getLeasePeriodStatus(lease, [], period, new Date(2026, 6, 6));
    expect(s.state).toBe('DUE_SOON');
    expect(s.daysLate).toBe(0);
  });

  it('is UPCOMING more than 5 days before the due day', () => {
    const s = getLeasePeriodStatus(lease, [], period, new Date(2026, 6, 1));
    expect(s.state).toBe('UPCOMING');
  });

  it('treats covering pending cheques as PENDING_CHEQUE, not PAID', () => {
    const s = getLeasePeriodStatus(
      lease,
      [paid(200_000, 'PENDING_CHEQUE')],
      period,
      new Date(2026, 6, 25)
    );
    expect(s.state).toBe('PENDING_CHEQUE');
  });

  it('ignores BOUNCED payments entirely', () => {
    const s = getLeasePeriodStatus(lease, [paid(200_000, 'BOUNCED')], period, new Date(2026, 6, 25));
    expect(s.state).toBe('LATE');
  });

  it('is not late when the due day precedes the lease start (mid-month move-in)', () => {
    const newLease = { ...lease, startDate: new Date(2026, 6, 20) };
    const s = getLeasePeriodStatus(newLease, [], period, new Date(2026, 6, 20));
    expect(s.state).toBe('UPCOMING');
    expect(s.daysLate).toBe(0);
  });
});

describe('computeLeaseArrears', () => {
  const fullLease = {
    ...lease,
    startDate: new Date(2026, 3, 1), // April 2026
    endDate: new Date(2027, 2, 31)
  };

  it('sums every past-due unpaid period and reports days since the oldest', () => {
    // Today: 25 Jul 2026. Due day 10. Unpaid: May, Jun, Jul (Apr was paid).
    const payments: PaymentLike[] = [
      { amountBaisa: 200_000, status: 'PAID', periodYear: 2026, periodMonth: 4 }
    ];
    const a = computeLeaseArrears(fullLease, payments, new Date(2026, 6, 25));
    expect(a.totalArrearsBaisa).toBe(600_000);
    expect(a.unpaidPeriods).toEqual([
      { year: 2026, month: 5 },
      { year: 2026, month: 6 },
      { year: 2026, month: 7 }
    ]);
    // Oldest unpaid due date: 10 May 2026 -> 76 days before 25 Jul 2026
    expect(a.daysLate).toBe(76);
  });

  it('is zero when everything due is paid (current month not yet due)', () => {
    const payments: PaymentLike[] = [4, 5, 6].map((m) => ({
      amountBaisa: 200_000,
      status: 'PAID',
      periodYear: 2026,
      periodMonth: m
    }));
    const a = computeLeaseArrears(fullLease, payments, new Date(2026, 6, 5));
    expect(a.totalArrearsBaisa).toBe(0);
    expect(a.daysLate).toBe(0);
  });
});

describe('leaseCoversPeriod', () => {
  it('includes partial months at both ends and excludes outside months', () => {
    const l = { startDate: new Date(2026, 4, 15), endDate: new Date(2026, 8, 10) };
    expect(leaseCoversPeriod(l, { year: 2026, month: 5 })).toBe(true);
    expect(leaseCoversPeriod(l, { year: 2026, month: 9 })).toBe(true);
    expect(leaseCoversPeriod(l, { year: 2026, month: 4 })).toBe(false);
    expect(leaseCoversPeriod(l, { year: 2026, month: 10 })).toBe(false);
  });
});
