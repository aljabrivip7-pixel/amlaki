import { describe, expect, it } from 'vitest';
import {
  daysUntilEnd,
  effectiveSubscriptionStatus,
  isExpiringSoon,
  isWritable
} from '@/lib/subscription';

const end = new Date(2026, 6, 15); // 15 Jul 2026

describe('effectiveSubscriptionStatus', () => {
  it('keeps TRIAL/ACTIVE until the end date inclusive', () => {
    expect(effectiveSubscriptionStatus({ status: 'TRIAL', endDate: end }, new Date(2026, 6, 10))).toBe('TRIAL');
    expect(effectiveSubscriptionStatus({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 15))).toBe('ACTIVE');
  });

  it('moves to GRACE for 7 days after the end date', () => {
    expect(effectiveSubscriptionStatus({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 16))).toBe('GRACE');
    expect(effectiveSubscriptionStatus({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 22))).toBe('GRACE');
  });

  it('freezes after the grace period', () => {
    expect(effectiveSubscriptionStatus({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 23))).toBe('FROZEN');
    expect(effectiveSubscriptionStatus({ status: 'ACTIVE', endDate: end }, new Date(2026, 11, 1))).toBe('FROZEN');
  });

  it('respects a custom grace length', () => {
    expect(
      effectiveSubscriptionStatus({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 25), 14)
    ).toBe('GRACE');
  });

  it('ignores a stale stored status — dates win', () => {
    expect(effectiveSubscriptionStatus({ status: 'FROZEN', endDate: end }, new Date(2026, 6, 1))).toBe('ACTIVE');
  });
});

describe('expiry warning', () => {
  it('warns within 5 days of the end date, not after', () => {
    expect(isExpiringSoon({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 11))).toBe(true);
    expect(isExpiringSoon({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 15))).toBe(true);
    expect(isExpiringSoon({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 9))).toBe(false);
    expect(isExpiringSoon({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 16))).toBe(false);
  });

  it('computes days until end', () => {
    expect(daysUntilEnd({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 10))).toBe(5);
    expect(daysUntilEnd({ status: 'ACTIVE', endDate: end }, new Date(2026, 6, 20))).toBe(-5);
  });
});

describe('isWritable', () => {
  it('only TRIAL and ACTIVE can write; GRACE is read-only; FROZEN locked', () => {
    expect(isWritable('TRIAL')).toBe(true);
    expect(isWritable('ACTIVE')).toBe(true);
    expect(isWritable('GRACE')).toBe(false);
    expect(isWritable('FROZEN')).toBe(false);
  });
});
