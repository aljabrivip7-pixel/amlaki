// Phones are stored in E.164 (+968...). Oman mobile numbers are 8 digits
// starting with 7 or 9.

const E164 = /^\+[1-9]\d{7,14}$/;

/**
 * Normalize user input into E.164. Bare 8-digit Omani numbers get +968.
 * Returns null when the input cannot be a valid phone number.
 */
export function normalizePhone(input: string): string | null {
  let s = input.trim().replace(/[\s\-().]/g, '');
  if (s === '') return null;
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (/^\d{8}$/.test(s) && /^[79]/.test(s)) s = `+968${s}`;
  if (/^968\d{8}$/.test(s)) s = `+${s}`;
  return E164.test(s) ? s : null;
}

export function isE164(s: string): boolean {
  return E164.test(s);
}

/** WhatsApp deep link (client-side only — no API integration in v1). */
export function whatsAppLink(phoneE164: string, text: string): string {
  const digits = phoneE164.replace(/^\+/, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
