import { describe, expect, it } from 'vitest';
import { canTransitionMaintenance } from '@/lib/enums';
import { formatTicketNumber, ticketWhatsAppMessage } from '@/lib/maintenance';
import { normalizePhone } from '@/lib/phone';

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
  it('follows New → Scheduled → In Progress → Completed', () => {
    expect(canTransitionMaintenance('new', 'scheduled')).toBe(true);
    expect(canTransitionMaintenance('scheduled', 'in_progress')).toBe(true);
    expect(canTransitionMaintenance('in_progress', 'completed')).toBe(true);
  });
  it('allows cancelling from any open state and reopening a completed ticket', () => {
    expect(canTransitionMaintenance('new', 'cancelled')).toBe(true);
    expect(canTransitionMaintenance('scheduled', 'cancelled')).toBe(true);
    expect(canTransitionMaintenance('in_progress', 'cancelled')).toBe(true);
    expect(canTransitionMaintenance('completed', 'in_progress')).toBe(true);
  });
  it('rejects invalid transitions', () => {
    expect(canTransitionMaintenance('new', 'completed')).toBe(false);
    expect(canTransitionMaintenance('cancelled', 'new')).toBe(false);
    expect(canTransitionMaintenance('completed', 'cancelled')).toBe(false);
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
