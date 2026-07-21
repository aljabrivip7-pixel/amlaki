// Enum-like constants. SQLite has no native enums, so these are the single
// source of truth, enforced by Zod at every boundary.

export const ROLES = ['ADMIN', 'OWNER'] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ar';

export const BUILDING_TYPES = ['RESIDENTIAL', 'COMMERCIAL', 'MIXED'] as const;
export type BuildingType = (typeof BUILDING_TYPES)[number];

export const UNIT_TYPES = ['STUDIO', 'BR1', 'BR2', 'BR3', 'SHOP', 'OFFICE', 'OTHER'] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export const UNIT_STATUSES = ['VACANT', 'OCCUPIED'] as const;
export type UnitStatus = (typeof UNIT_STATUSES)[number];

export const LEASE_STATUSES = ['ACTIVE', 'ENDED', 'TERMINATED'] as const;
export type LeaseStatus = (typeof LEASE_STATUSES)[number];

export const PAYMENT_METHODS = ['CASH', 'BANK_TRANSFER', 'CHEQUE'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['PAID', 'PENDING_CHEQUE', 'BOUNCED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SUBSCRIPTION_STATUSES = ['TRIAL', 'ACTIVE', 'GRACE', 'FROZEN'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const RENEWAL_METHODS = ['MANUAL', 'AUTO'] as const;
export type RenewalMethod = (typeof RENEWAL_METHODS)[number];

export const NOTIFICATION_TYPES = [
  'RENT_DUE_SOON',
  'RENT_LATE',
  'LEASE_EXPIRING',
  'CHEQUE_DUE',
  'SUBSCRIPTION_EXPIRING',
  'MAINTENANCE_NEW'
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

// ---------------------------------------------------------------------------
// Maintenance operations center
// ---------------------------------------------------------------------------

export const MAINTENANCE_SOURCES = ['public', 'manual'] as const;
export type MaintenanceSource = (typeof MAINTENANCE_SOURCES)[number];

export const MAINTENANCE_STATUSES = [
  'new',
  'scheduled',
  'in_progress',
  'completed',
  'cancelled'
] as const;
export type MaintenanceStatus = (typeof MAINTENANCE_STATUSES)[number];

/** Statuses that count as "open" (still need work). */
export const MAINTENANCE_OPEN_STATUSES: readonly MaintenanceStatus[] = [
  'new',
  'scheduled',
  'in_progress'
];

export const MAINTENANCE_ISSUE_TYPES = [
  'PLUMBING',
  'ELECTRICAL',
  'AC',
  'STRUCTURAL',
  'PEST',
  'OTHER'
] as const;
export type MaintenanceIssueType = (typeof MAINTENANCE_ISSUE_TYPES)[number];

// Allowed status transitions. Enforced on the server; the client never decides.
// Flow: New → Scheduled → In Progress → Completed. Cancel from any open state.
export const MAINTENANCE_STATUS_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  new: ['scheduled', 'in_progress', 'cancelled'],
  scheduled: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: ['in_progress'],
  cancelled: []
};

export function canTransitionMaintenance(
  from: MaintenanceStatus,
  to: MaintenanceStatus
): boolean {
  return MAINTENANCE_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Timestamp column captured when a request enters a given status. */
export const MAINTENANCE_STATUS_TIMESTAMP: Partial<Record<MaintenanceStatus, string>> = {
  scheduled: 'scheduledAt',
  in_progress: 'startedAt',
  completed: 'completedAt',
  cancelled: 'cancelledAt'
};

export const MAINTENANCE_ACTIVITY_TYPES = [
  'RECEIVED',
  'STATUS_CHANGED',
  'COST_SET',
  'COMPLETED',
  'CANCELLED'
] as const;
export type MaintenanceActivityType = (typeof MAINTENANCE_ACTIVITY_TYPES)[number];
