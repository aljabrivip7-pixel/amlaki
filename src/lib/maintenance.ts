// Pure maintenance helpers: Arabic normalization, Google-Form option parsing,
// issue-type normalization, linking-status decision, and ticket formatting.
// No I/O — unit tested in tests/maintenance.test.ts. DB lookups live in the
// service layer (src/server/services/maintenance-service.ts).

import type {
  MaintenanceIssueType,
  MaintenanceLinkingStatus
} from './enums';

// --- Arabic text normalization -------------------------------------------

/**
 * Normalize Arabic text for safe EXACT matching:
 *  - unify alef variants (أ إ آ ٱ → ا) and alef maqsura (ى → ي)
 *  - drop tatweel, diacritics (tashkeel)
 *  - collapse whitespace, trim, lowercase latin
 * This is used only for exact-equality comparison, never fuzzy matching.
 */
export function normalizeArabic(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/[ـ]/g, '') // tatweel
    .replace(/[ً-ٰٟ]/g, '') // tashkeel / superscript alef
    .replace(/[أإآٱ]/g, 'ا') // alef variants → ا
    .replace(/ى/g, 'ي') // ى → ي
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// --- Google Form option parsing ------------------------------------------

// An identifier is the token before " | ". It must look like an id (no spaces,
// only id-safe characters) to be treated as one — otherwise the whole value is
// a plain label.
const ID_TOKEN = /^[A-Za-z0-9_-]+$/;

export interface ParsedBuildingOption {
  idCandidate: string | null;
  nameLabel: string;
}

/** Parse "{buildingId} | بناية الأمل" or a plain "بناية الأمل". */
export function parseBuildingOption(raw: string): ParsedBuildingOption {
  const value = raw.trim();
  const barIndex = value.indexOf('|');
  if (barIndex > 0) {
    const left = value.slice(0, barIndex).trim();
    const right = value.slice(barIndex + 1).trim();
    if (ID_TOKEN.test(left) && right.length > 0) {
      return { idCandidate: left, nameLabel: right };
    }
  }
  return { idCandidate: null, nameLabel: value };
}

export interface ParsedUnitOption {
  idCandidate: string | null;
  unitLabel: string;
  /** Best-effort unit number extracted from the label ("وحدة 1" → "1"). */
  extractedNumber: string | null;
}

/** Parse "{unitId} | بناية الأمل - وحدة 1" or a plain "وحدة 1" / "1". */
export function parseUnitOption(raw: string): ParsedUnitOption {
  const value = raw.trim();
  const barIndex = value.indexOf('|');
  if (barIndex > 0) {
    const left = value.slice(0, barIndex).trim();
    const right = value.slice(barIndex + 1).trim();
    if (ID_TOKEN.test(left) && right.length > 0) {
      return { idCandidate: left, unitLabel: right, extractedNumber: extractUnitNumber(right) };
    }
  }
  return { idCandidate: null, unitLabel: value, extractedNumber: extractUnitNumber(value) };
}

/**
 * Extract a unit number from labels like "وحدة 1", "شقة 12", "Unit 3B",
 * "محل S1", or "بناية الأمل - وحدة 1". Returns the trimmed value itself when it
 * is already a bare number/code. Never guesses across ambiguous separators.
 */
export function extractUnitNumber(label: string): string | null {
  const value = label.trim();
  if (value === '') return null;

  // "... - وحدة 1" → take the part after the last dash if present
  const afterDash = value.includes(' - ') ? value.slice(value.lastIndexOf(' - ') + 3).trim() : value;

  const keyword = afterDash.match(
    /(?:وحدة|شقة|محل|مكتب|unit|apt|apartment|shop|office)\s*[:#-]?\s*([\p{L}\p{N}]+)/iu
  );
  if (keyword && keyword[1]) return keyword[1].trim();

  // Bare token like "1", "S1", "12B"
  if (/^[\p{L}\p{N}]+$/u.test(afterDash)) return afterDash;

  return null;
}

// --- Issue type normalization --------------------------------------------

// Maps common Arabic/English submitted labels to a canonical issue type.
// Unknown values fall back to OTHER while the original is always preserved.
const ISSUE_TYPE_SYNONYMS: Array<[MaintenanceIssueType, string[]]> = [
  ['PLUMBING', ['سباكة', 'سباك', 'تسريب', 'مياه', 'ماء', 'صرف', 'plumbing', 'water', 'leak']],
  ['ELECTRICAL', ['كهرباء', 'كهربائي', 'كهرباء', 'تمديدات', 'electrical', 'electricity', 'power']],
  ['AC', ['تكييف', 'مكيف', 'تبريد', 'تدفئة', 'ac', 'air condition', 'hvac', 'cooling']],
  ['APPLIANCES', ['أجهزة', 'جهاز', 'ثلاجة', 'غسالة', 'فرن', 'سخان', 'appliance', 'appliances']],
  ['CARPENTRY', ['نجارة', 'باب', 'أبواب', 'خزانة', 'نافذة', 'شباك', 'carpentry', 'door', 'window']],
  ['PAINTING', ['دهان', 'صبغ', 'طلاء', 'paint', 'painting']],
  ['ELEVATOR', ['مصعد', 'أسانسير', 'elevator', 'lift']],
  ['CLEANING', ['نظافة', 'تنظيف', 'cleaning']],
  ['PEST', ['حشرات', 'مكافحة', 'قوارض', 'pest', 'insect']],
  ['SECURITY', ['أمن', 'حماية', 'كاميرا', 'قفل', 'security', 'lock', 'camera']]
];

export function normalizeIssueType(raw: string): MaintenanceIssueType {
  const norm = normalizeArabic(raw);
  for (const [canonical, synonyms] of ISSUE_TYPE_SYNONYMS) {
    for (const s of synonyms) {
      if (norm.includes(normalizeArabic(s))) return canonical;
    }
  }
  return 'OTHER';
}

// --- Ticket number formatting --------------------------------------------

export function formatTicketNumber(year: number, sequence: number): string {
  return `MNT-${year}-${String(sequence).padStart(6, '0')}`;
}

export function ticketCounterKey(year: number): string {
  return `maintenance-ticket:${year}`;
}

// --- Linking status decision ---------------------------------------------

export interface LinkingSignals {
  buildingMatched: boolean;
  unitMatched: boolean;
  /** An active lease was found for the unit at submission time. */
  leaseMatched: boolean;
  /** A tenant was confidently identified (via lease or exact phone). */
  tenantMatched: boolean;
  /** The reporter phone matched the linked tenant's stored phone. */
  phoneVerified: boolean;
  /** A hard conflict needing a human (ambiguous name, unit/building mismatch,
   *  multiple overlapping active leases, unit matched without a building). */
  needsReview: boolean;
}

/**
 * Decide the linking status from the resolved signals. Conservative by design:
 * anything ambiguous becomes needs_review, never a wrong auto-link.
 *
 * A tenant is only "verified" (→ linked) when the reporter phone matches the
 * tenant record. An active-lease tenant whose phone does not match is kept as
 * the authoritative occupant but the ticket is flagged partially_linked so a
 * human confirms it.
 */
export function decideLinkingStatus(s: LinkingSignals): MaintenanceLinkingStatus {
  if (s.needsReview) return 'needs_review';
  if (!s.buildingMatched && !s.unitMatched) return 'unlinked';
  // Building matched but unit not resolved → a human should finish the link.
  if (s.buildingMatched && !s.unitMatched) return 'needs_review';
  // Building + unit resolved from here on.
  if (s.tenantMatched && s.phoneVerified) return 'linked';
  return 'partially_linked';
}

// --- WhatsApp reminder template ------------------------------------------

export interface TicketWhatsAppParams {
  name: string;
  ticketNumber: string;
  issueTypeLabel: string;
}

/** Arabic prefilled message body (tenant-facing). */
export function ticketWhatsAppMessage(p: TicketWhatsAppParams): string {
  return `مرحبًا ${p.name}،\nتم استلام بلاغ الصيانة رقم ${p.ticketNumber} بخصوص ${p.issueTypeLabel}.\nسيتم التواصل معك لتأكيد موعد الزيارة.`;
}
