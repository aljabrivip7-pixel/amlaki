// Pure maintenance helpers: ticket-number formatting and the tenant-facing
// WhatsApp confirmation template. Unit tested in tests/maintenance.test.ts.
// (Requests are created from the owner's public request page, where the
// building/unit are picked explicitly — so there is no parsing or fuzzy
// matching to do here anymore.)

export function formatTicketNumber(year: number, sequence: number): string {
  return `MNT-${year}-${String(sequence).padStart(6, '0')}`;
}

export function ticketCounterKey(year: number): string {
  return `maintenance-ticket:${year}`;
}

export interface TicketWhatsAppParams {
  name: string;
  ticketNumber: string;
  issueTypeLabel: string;
}

/** Arabic prefilled message body (owner → tenant). */
export function ticketWhatsAppMessage(p: TicketWhatsAppParams): string {
  return `مرحبًا ${p.name}،\nبخصوص بلاغ الصيانة رقم ${p.ticketNumber} (${p.issueTypeLabel})،\nسيتم التواصل معك لتأكيد موعد الزيارة.`;
}
