// Gregorian dates everywhere, Latin digits in both locales.

export function formatDate(date: Date, locale: string): string {
  const tag = locale === 'ar' ? 'ar-OM-u-nu-latn-ca-gregory' : 'en-GB';
  return new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }).format(
    date
  );
}

export function formatMonthYear(year: number, month: number, locale: string): string {
  const tag = locale === 'ar' ? 'ar-OM-u-nu-latn-ca-gregory' : 'en-GB';
  return new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric' }).format(
    new Date(Date.UTC(year, month - 1, 1))
  );
}

export function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

export function addDays(d: Date, days: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + days);
  return c;
}

export function addMonths(d: Date, months: number): Date {
  const c = new Date(d);
  c.setMonth(c.getMonth() + months);
  return c;
}

/** Whole days from `a` to `b` (positive when b is after a), ignoring time. */
export function daysBetween(a: Date, b: Date): number {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(ms / 86_400_000);
}

export interface Period {
  year: number;
  month: number; // 1–12
}

export function currentPeriod(today: Date): Period {
  return { year: today.getFullYear(), month: today.getMonth() + 1 };
}

export function periodOf(date: Date): Period {
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

export function samePeriod(a: Period, b: Period): boolean {
  return a.year === b.year && a.month === b.month;
}

/** The rent due date for a period given rentDueDay (1–28, so always valid). */
export function dueDateFor(period: Period, rentDueDay: number): Date {
  return new Date(period.year, period.month - 1, rentDueDay);
}

/** For <input type="date"> values. */
export function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
