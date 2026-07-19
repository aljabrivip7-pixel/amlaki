// "Send reminder" — opens wa.me with a polite prefilled message. Client-side
// link only, no WhatsApp API. Template lives in the translation files; the
// tenant's likely language defaults to Arabic (v1 has no per-tenant language).

import { getTranslations } from 'next-intl/server';
import { formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { whatsAppLink } from '@/lib/phone';

export async function WhatsAppReminder({
  phone,
  tenantName,
  amountBaisa,
  periodYear,
  periodMonth,
  compact = false
}: {
  phone: string;
  tenantName: string;
  amountBaisa: number;
  periodYear: number;
  periodMonth: number;
  compact?: boolean;
}) {
  // Tenant-facing message: Arabic template regardless of the owner's UI locale
  const tAr = await getTranslations({ locale: 'ar', namespace: 'whatsapp' });
  const tUi = await getTranslations('whatsapp');
  const message = tAr('reminder', {
    tenant: tenantName,
    amount: formatOMR(amountBaisa, 'ar'),
    period: formatMonthYear(periodYear, periodMonth, 'ar')
  });
  return (
    <a
      href={whatsAppLink(phone, message)}
      target="_blank"
      rel="noopener noreferrer"
      className={compact ? 'btn-success !min-h-9 !px-3 !py-1.5 !text-xs' : 'btn-success'}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
        <path d="M17.5 14.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.11 3.22 5.1 4.51.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35z" />
        <path d="M12.05 2C6.55 2 2.08 6.46 2.08 11.95c0 1.76.46 3.47 1.34 4.98L2 22l5.2-1.36a9.96 9.96 0 0 0 4.84 1.23h.01c5.49 0 9.96-4.46 9.96-9.95A9.9 9.9 0 0 0 12.05 2zm0 18.18h-.01a8.26 8.26 0 0 1-4.21-1.15l-.3-.18-3.09.8.83-3-.2-.31a8.24 8.24 0 0 1-1.27-4.39c0-4.56 3.72-8.27 8.29-8.27a8.23 8.23 0 0 1 8.27 8.28c0 4.56-3.72 8.22-8.31 8.22z" />
      </svg>
      {tUi('sendReminder')}
    </a>
  );
}
