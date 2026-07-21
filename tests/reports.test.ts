import { describe, expect, it } from 'vitest';
import {
  customRange,
  monthRange,
  monthsInRange,
  overlapDays,
  rangeDays,
  resolveRangeFromParams,
  yearRange
} from '@/lib/report-range';

const ref = new Date(2026, 6, 15); // 15 Jul 2026

describe('range builders', () => {
  it('monthRange spans the full month', () => {
    const r = monthRange(ref);
    expect(r.start.getFullYear()).toBe(2026);
    expect(r.start.getMonth()).toBe(6);
    expect(r.start.getDate()).toBe(1);
    expect(r.end.getDate()).toBe(31);
    expect(rangeDays(r)).toBe(31);
  });

  it('yearRange spans the full year', () => {
    const r = yearRange(ref);
    expect(r.start.getMonth()).toBe(0);
    expect(r.end.getMonth()).toBe(11);
    expect(r.end.getDate()).toBe(31);
    expect(monthsInRange(r)).toHaveLength(12);
  });

  it('customRange normalizes and orders the bounds', () => {
    const r = customRange(new Date(2026, 5, 10), new Date(2026, 5, 3));
    expect(r.start.getDate()).toBe(3);
    expect(r.end.getDate()).toBe(10);
    expect(rangeDays(r)).toBe(8);
  });
});

describe('monthsInRange', () => {
  it('lists a single month for a one-month range', () => {
    expect(monthsInRange(monthRange(ref))).toEqual([{ year: 2026, month: 7 }]);
  });
  it('lists every month a custom range touches', () => {
    const r = customRange(new Date(2026, 4, 20), new Date(2026, 7, 3));
    expect(monthsInRange(r)).toEqual([
      { year: 2026, month: 5 },
      { year: 2026, month: 6 },
      { year: 2026, month: 7 },
      { year: 2026, month: 8 }
    ]);
  });
});

describe('overlapDays (occupancy / vacancy)', () => {
  const rStart = new Date(2026, 6, 1);
  const rEnd = new Date(2026, 6, 31);
  it('counts a fully-covering interval as the whole range', () => {
    expect(overlapDays(rStart, rEnd, new Date(2026, 0, 1), new Date(2027, 0, 1))).toBe(31);
  });
  it('counts a partial overlap', () => {
    // Lease covers 20 Jul onward → 20..31 = 12 days
    expect(overlapDays(rStart, rEnd, new Date(2026, 6, 20), new Date(2027, 0, 1))).toBe(12);
  });
  it('returns 0 for no overlap', () => {
    expect(overlapDays(rStart, rEnd, new Date(2026, 3, 1), new Date(2026, 3, 30))).toBe(0);
  });
});

describe('resolveRangeFromParams', () => {
  it('defaults to this month', () => {
    expect(resolveRangeFromParams({}, ref).kind).toBe('month');
  });
  it('resolves year', () => {
    const r = resolveRangeFromParams({ range: 'year' }, ref);
    expect(r.kind).toBe('year');
    expect(r.start.getMonth()).toBe(0);
  });
  it('resolves a valid custom range', () => {
    const r = resolveRangeFromParams({ range: 'custom', from: '2026-03-01', to: '2026-05-31' }, ref);
    expect(r.kind).toBe('custom');
    expect(monthsInRange(r)).toHaveLength(3);
  });
  it('falls back to month when custom dates are missing/invalid', () => {
    expect(resolveRangeFromParams({ range: 'custom', from: 'bad' }, ref).kind).toBe('month');
  });
});

// Occupancy-rate formula used by the building report (kept simple + pure here).
describe('occupancy rate', () => {
  const rate = (occ: number, total: number) => (total > 0 ? Math.round((occ / total) * 100) : 0);
  it('computes a rounded percentage', () => {
    expect(rate(9, 15)).toBe(60);
    expect(rate(1, 3)).toBe(33);
    expect(rate(0, 0)).toBe(0);
  });
});
