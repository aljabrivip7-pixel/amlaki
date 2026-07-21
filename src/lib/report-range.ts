// Pure date-range helpers for the reporting module. Unit tested in
// tests/reports.test.ts.

export type RangeKind = 'month' | 'year' | 'custom';

export interface DateRange {
  kind: RangeKind;
  start: Date; // inclusive, start of day
  end: Date; // inclusive, end of day
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}
function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

/** This-month range for the month containing `ref`. */
export function monthRange(ref: Date): DateRange {
  const start = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const end = endOfDay(new Date(ref.getFullYear(), ref.getMonth() + 1, 0));
  return { kind: 'month', start, end };
}

/** This-year range for the year containing `ref`. */
export function yearRange(ref: Date): DateRange {
  const start = new Date(ref.getFullYear(), 0, 1);
  const end = endOfDay(new Date(ref.getFullYear(), 11, 31));
  return { kind: 'year', start, end };
}

/** Custom inclusive range (dates normalized to start/end of day). */
export function customRange(start: Date, end: Date): DateRange {
  const s = startOfDay(start);
  const e = endOfDay(end);
  return { kind: 'custom', start: s <= e ? s : e, end: s <= e ? e : s };
}

export interface Month {
  year: number;
  month: number; // 1–12
}

/** Every calendar month the range touches, in order (capped at 24). */
export function monthsInRange(range: DateRange): Month[] {
  const out: Month[] = [];
  const cursor = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
  const last = new Date(range.end.getFullYear(), range.end.getMonth(), 1);
  let guard = 0;
  while (cursor <= last && guard < 24) {
    out.push({ year: cursor.getFullYear(), month: cursor.getMonth() + 1 });
    cursor.setMonth(cursor.getMonth() + 1);
    guard += 1;
  }
  return out;
}

/** Whole days in the range that fall within [a,b] for a given unit interval. */
export function overlapDays(rangeStart: Date, rangeEnd: Date, intervalStart: Date, intervalEnd: Date): number {
  const s = Math.max(startOfDay(rangeStart).getTime(), startOfDay(intervalStart).getTime());
  const e = Math.min(startOfDay(rangeEnd).getTime(), startOfDay(intervalEnd).getTime());
  if (e < s) return 0;
  return Math.round((e - s) / 86_400_000) + 1;
}

/** Total inclusive days in a range. */
export function rangeDays(range: DateRange): number {
  return Math.round((startOfDay(range.end).getTime() - startOfDay(range.start).getTime()) / 86_400_000) + 1;
}

function parseISODate(s: string | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Resolve a DateRange from URL search params:
 *   range=month|year|custom (default month), from=YYYY-MM-DD, to=YYYY-MM-DD.
 * `now` is injectable for testing. Custom falls back to the current month when
 * the dates are missing/invalid.
 */
export function resolveRangeFromParams(
  params: { range?: string; from?: string; to?: string },
  now: Date = new Date()
): DateRange {
  if (params.range === 'year') return yearRange(now);
  if (params.range === 'custom') {
    const from = parseISODate(params.from);
    const to = parseISODate(params.to);
    if (from && to) return customRange(from, to);
    return monthRange(now);
  }
  return monthRange(now);
}
