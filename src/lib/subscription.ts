// Subscription lifecycle. The effective status is ALWAYS computed from dates
// so nothing depends on a cron having run. Pure — unit tested.

import { addDays, daysBetween, startOfDay } from './dates';

export const DEFAULT_GRACE_DAYS = 7;
export const EXPIRY_WARNING_DAYS = 5;

export type EffectiveStatus = 'TRIAL' | 'ACTIVE' | 'GRACE' | 'FROZEN';

export interface SubscriptionLike {
  status: string; // stored status (TRIAL | ACTIVE | GRACE | FROZEN)
  endDate: Date;
}

export function effectiveSubscriptionStatus(
  sub: SubscriptionLike,
  now: Date,
  graceDays: number = DEFAULT_GRACE_DAYS
): EffectiveStatus {
  const today = startOfDay(now);
  const end = startOfDay(sub.endDate);
  if (today <= end) {
    return sub.status === 'TRIAL' ? 'TRIAL' : 'ACTIVE';
  }
  const graceEnd = addDays(end, graceDays);
  if (today <= graceEnd) return 'GRACE';
  return 'FROZEN';
}

/** Days remaining until endDate (negative = already past). */
export function daysUntilEnd(sub: SubscriptionLike, now: Date): number {
  return daysBetween(startOfDay(now), startOfDay(sub.endDate));
}

/** True when the subscription ends within EXPIRY_WARNING_DAYS (and not yet expired). */
export function isExpiringSoon(sub: SubscriptionLike, now: Date): boolean {
  const d = daysUntilEnd(sub, now);
  return d >= 0 && d <= EXPIRY_WARNING_DAYS;
}

/** GRACE = read-only; FROZEN = locked out. */
export function isWritable(status: EffectiveStatus): boolean {
  return status === 'TRIAL' || status === 'ACTIVE';
}
