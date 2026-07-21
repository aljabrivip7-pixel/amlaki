import { describe, expect, it } from 'vitest';
import { canTransitionMaintenance } from '@/lib/enums';
import {
  decideLinkingStatus,
  extractUnitNumber,
  formatTicketNumber,
  normalizeArabic,
  normalizeIssueType,
  parseBuildingOption,
  parseUnitOption,
  ticketWhatsAppMessage,
  type LinkingSignals
} from '@/lib/maintenance';
import { normalizePhone } from '@/lib/phone';

describe('normalizeArabic', () => {
  it('unifies alef/yaa variants and strips tatweel + diacritics', () => {
    expect(normalizeArabic('بِنايةُ الأمل')).toBe(normalizeArabic('بناية الامل'));
    expect(normalizeArabic('مبنــى')).toBe('مبني');
    expect(normalizeArabic('  بناية   الصفا ')).toBe('بناية الصفا');
  });
});

describe('parseBuildingOption', () => {
  it('parses identifier-based options', () => {
    const p = parseBuildingOption('cm_building_123 | بناية الأمل');
    expect(p.idCandidate).toBe('cm_building_123');
    expect(p.nameLabel).toBe('بناية الأمل');
  });

  it('treats a plain Arabic label as a name (no id)', () => {
    const p = parseBuildingOption('بناية الأمل');
    expect(p.idCandidate).toBeNull();
    expect(p.nameLabel).toBe('بناية الأمل');
  });

  it('does not treat a spaced left side as an id', () => {
    const p = parseBuildingOption('بناية الأمل | صحار');
    expect(p.idCandidate).toBeNull();
  });
});

describe('parseUnitOption / extractUnitNumber', () => {
  it('parses identifier-based unit options', () => {
    const p = parseUnitOption('cm_unit_456 | بناية الأمل - وحدة 1');
    expect(p.idCandidate).toBe('cm_unit_456');
    expect(p.extractedNumber).toBe('1');
  });

  it('extracts unit numbers from common Arabic/English labels', () => {
    expect(extractUnitNumber('وحدة 1')).toBe('1');
    expect(extractUnitNumber('شقة 12')).toBe('12');
    expect(extractUnitNumber('محل S1')).toBe('S1');
    expect(extractUnitNumber('Unit 3B')).toBe('3B');
    expect(extractUnitNumber('بناية الأمل - وحدة 7')).toBe('7');
    expect(extractUnitNumber('101')).toBe('101');
  });
});

describe('normalizeIssueType', () => {
  it('maps Arabic and English synonyms to canonical types', () => {
    expect(normalizeIssueType('سباكة')).toBe('PLUMBING');
    expect(normalizeIssueType('تسريب مياه')).toBe('PLUMBING');
    expect(normalizeIssueType('كهرباء')).toBe('ELECTRICAL');
    expect(normalizeIssueType('تكييف')).toBe('AC');
    expect(normalizeIssueType('Elevator')).toBe('ELEVATOR');
  });

  it('falls back to OTHER for unknown values', () => {
    expect(normalizeIssueType('شيء غير معروف')).toBe('OTHER');
  });
});

describe('decideLinkingStatus', () => {
  const base: LinkingSignals = {
    buildingMatched: false,
    unitMatched: false,
    leaseMatched: false,
    tenantMatched: false,
    phoneVerified: false,
    needsReview: false
  };

  it('unlinked when neither building nor unit match', () => {
    expect(decideLinkingStatus(base)).toBe('unlinked');
  });

  it('linked when building + unit + verified tenant', () => {
    expect(
      decideLinkingStatus({
        ...base,
        buildingMatched: true,
        unitMatched: true,
        tenantMatched: true,
        leaseMatched: true,
        phoneVerified: true
      })
    ).toBe('linked');
  });

  it('partially_linked when an active-lease tenant is kept but the phone does not match', () => {
    expect(
      decideLinkingStatus({
        ...base,
        buildingMatched: true,
        unitMatched: true,
        tenantMatched: true,
        leaseMatched: true,
        phoneVerified: false
      })
    ).toBe('partially_linked');
  });

  it('partially_linked when building + unit but no tenant', () => {
    expect(
      decideLinkingStatus({ ...base, buildingMatched: true, unitMatched: true })
    ).toBe('partially_linked');
  });

  it('needs_review when building matched but unit not resolved', () => {
    expect(decideLinkingStatus({ ...base, buildingMatched: true })).toBe('needs_review');
  });

  it('needs_review on a hard conflict', () => {
    expect(
      decideLinkingStatus({ ...base, buildingMatched: true, unitMatched: true, needsReview: true })
    ).toBe('needs_review');
  });
});

describe('phone normalization (Oman)', () => {
  it('adds +968 to bare 8-digit local numbers', () => {
    expect(normalizePhone('92887766')).toBe('+96892887766');
    expect(normalizePhone('99887755')).toBe('+96899887755');
  });
  it('keeps valid international numbers', () => {
    expect(normalizePhone('+96891234567')).toBe('+96891234567');
    expect(normalizePhone('00968 9123 4567')).toBe('+96891234567');
  });
  it('rejects invalid input', () => {
    expect(normalizePhone('12')).toBeNull();
    expect(normalizePhone('abc')).toBeNull();
  });
});

describe('ticket number formatting', () => {
  it('zero-pads to MNT-YYYY-000001', () => {
    expect(formatTicketNumber(2026, 1)).toBe('MNT-2026-000001');
    expect(formatTicketNumber(2026, 42)).toBe('MNT-2026-000042');
    expect(formatTicketNumber(2027, 123456)).toBe('MNT-2027-123456');
  });
});

describe('status transitions', () => {
  it('allows valid transitions', () => {
    expect(canTransitionMaintenance('new', 'assigned')).toBe(true);
    expect(canTransitionMaintenance('in_progress', 'completed')).toBe(true);
    expect(canTransitionMaintenance('completed', 'closed')).toBe(true);
  });
  it('rejects invalid transitions', () => {
    expect(canTransitionMaintenance('new', 'completed')).toBe(false);
    expect(canTransitionMaintenance('closed', 'new')).toBe(false);
    expect(canTransitionMaintenance('cancelled', 'assigned')).toBe(false);
  });
});

describe('whatsapp message', () => {
  it('includes name, ticket, and issue type', () => {
    const msg = ticketWhatsAppMessage({ name: 'أحمد', ticketNumber: 'MNT-2026-000001', issueTypeLabel: 'سباكة' });
    expect(msg).toContain('أحمد');
    expect(msg).toContain('MNT-2026-000001');
    expect(msg).toContain('سباكة');
  });
});
