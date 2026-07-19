// All money is stored as integer baisa (1 OMR = 1000 baisa) to avoid float
// errors. Formatting always uses Latin digits, three decimals.

const OMR_SYMBOL_AR = 'ر.ع';
const OMR_SYMBOL_EN = 'OMR';

/** "245500 baisa" -> "245.500" (no symbol, grouped integer part) */
export function baisaToOMRString(baisa: number): string {
  if (!Number.isFinite(baisa)) return '0.000';
  const negative = baisa < 0;
  const abs = Math.abs(Math.round(baisa));
  const rial = Math.floor(abs / 1000);
  const fraction = String(abs % 1000).padStart(3, '0');
  const grouped = rial.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}${grouped}.${fraction}`;
}

/** Format baisa with the locale-appropriate OMR symbol. */
export function formatOMR(baisa: number, locale: string): string {
  const amount = baisaToOMRString(baisa);
  return locale === 'ar' ? `${amount} ${OMR_SYMBOL_AR}` : `${OMR_SYMBOL_EN} ${amount}`;
}

/**
 * Parse user input like "245.5", "245.500", "1,200", "245" into baisa.
 * Returns null for invalid input. Max 3 decimal places.
 */
export function parseOMRToBaisa(input: string): number | null {
  const cleaned = input.trim().replace(/,/g, '').replace(/٫/g, '.');
  if (cleaned === '') return null;
  if (!/^-?\d+(\.\d{1,3})?$/.test(cleaned)) return null;
  const negative = cleaned.startsWith('-');
  const [intPart, fracPart = ''] = cleaned.replace('-', '').split('.');
  const rial = parseInt(intPart || '0', 10);
  const baisa = parseInt(fracPart.padEnd(3, '0') || '0', 10);
  if (!Number.isSafeInteger(rial * 1000 + baisa)) return null;
  const total = rial * 1000 + baisa;
  return negative ? -total : total;
}
