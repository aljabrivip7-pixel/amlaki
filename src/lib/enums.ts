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
  'MAINTENANCE_NEW',
  'MAINTENANCE_NEEDS_REVIEW'
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

// ---------------------------------------------------------------------------
// Maintenance operations center
// ---------------------------------------------------------------------------

export const MAINTENANCE_SOURCES = ['google_forms', 'manual', 'tenant_portal', 'staff'] as const;
export type MaintenanceSource = (typeof MAINTENANCE_SOURCES)[number];

export const MAINTENANCE_STATUSES = [
  'new',
  'under_review',
  'assigned',
  'appointment_scheduled',
  'waiting_for_tenant',
  'waiting_for_approval',
  'waiting_for_parts',
  'in_progress',
  'completed',
  'closed',
  'cancelled'
] as const;
export type MaintenanceStatus = (typeof MAINTENANCE_STATUSES)[number];

/** Statuses that count as "open" (still need work). */
export const MAINTENANCE_OPEN_STATUSES: readonly MaintenanceStatus[] = [
  'new',
  'under_review',
  'assigned',
  'appointment_scheduled',
  'waiting_for_tenant',
  'waiting_for_approval',
  'waiting_for_parts',
  'in_progress'
];

/** Statuses that represent "waiting on something/someone". */
export const MAINTENANCE_WAITING_STATUSES: readonly MaintenanceStatus[] = [
  'waiting_for_tenant',
  'waiting_for_approval',
  'waiting_for_parts'
];

export const MAINTENANCE_LINKING_STATUSES = [
  'linked',
  'partially_linked',
  'needs_review',
  'unlinked'
] as const;
export type MaintenanceLinkingStatus = (typeof MAINTENANCE_LINKING_STATUSES)[number];

export const MAINTENANCE_PRIORITIES = ['normal', 'urgent', 'emergency'] as const;
export type MaintenancePriority = (typeof MAINTENANCE_PRIORITIES)[number];

export const MAINTENANCE_COST_RESPONSIBILITIES = [
  'owner',
  'tenant',
  'management_company',
  'shared_building_expense',
  'pending_decision'
] as const;
export type MaintenanceCostResponsibility = (typeof MAINTENANCE_COST_RESPONSIBILITIES)[number];

export const MAINTENANCE_ISSUE_TYPES = [
  'PLUMBING',
  'ELECTRICAL',
  'AC',
  'APPLIANCES',
  'CARPENTRY',
  'PAINTING',
  'ELEVATOR',
  'CLEANING',
  'PEST',
  'SECURITY',
  'OTHER'
] as const;
export type MaintenanceIssueType = (typeof MAINTENANCE_ISSUE_TYPES)[number];

// Allowed status transitions. Enforced on the server; the client never decides.
export const MAINTENANCE_STATUS_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  new: ['under_review', 'assigned', 'cancelled'],
  under_review: ['assigned', 'waiting_for_tenant', 'waiting_for_approval', 'cancelled'],
  assigned: ['appointment_scheduled', 'in_progress', 'waiting_for_tenant', 'cancelled'],
  appointment_scheduled: ['in_progress', 'waiting_for_tenant', 'cancelled'],
  in_progress: ['waiting_for_parts', 'waiting_for_approval', 'completed'],
  waiting_for_tenant: ['under_review', 'assigned', 'appointment_scheduled', 'cancelled'],
  waiting_for_approval: ['assigned', 'in_progress', 'cancelled'],
  waiting_for_parts: ['in_progress', 'completed'],
  completed: ['closed', 'in_progress'],
  closed: [],
  cancelled: []
};

export function canTransitionMaintenance(
  from: MaintenanceStatus,
  to: MaintenanceStatus
): boolean {
  return MAINTENANCE_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export const MAINTENANCE_ACTIVITY_TYPES = [
  'RECEIVED',
  'BUILDING_LINKED_AUTO',
  'UNIT_LINKED_AUTO',
  'TENANT_LINKED_AUTO',
  'AUTO_LINK_FAILED',
  'ASSIGNED',
  'STATUS_CHANGED',
  'APPOINTMENT_SCHEDULED',
  'NOTE_ADDED',
  'COST_SET',
  'COST_RESPONSIBILITY_CHANGED',
  'LINK_CORRECTED',
  'LINK_REMOVED',
  'COMPLETED',
  'CLOSED',
  'CANCELLED'
] as const;
export type MaintenanceActivityType = (typeof MAINTENANCE_ACTIVITY_TYPES)[number];
