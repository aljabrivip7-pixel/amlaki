// Server-safe maintenance status badge + WhatsApp action. Status is never
// conveyed by color alone — every badge carries a text label.

import { getTranslations } from 'next-intl/server';
import { ticketWhatsAppMessage } from '@/lib/maintenance';
import { whatsAppLink } from '@/lib/phone';
import { IconWhatsApp } from './icons';
import { Chip, type ChipTone } from './ui';

const STATUS_TONE: Record<string, ChipTone> = {
  new: 'amber',
  scheduled: 'navy',
  in_progress: 'navy',
  completed: 'green',
  cancelled: 'gray'
};

export async function StatusBadge({ status }: { status: string }) {
  const t = await getTranslations('maintenance.statuses');
  return <Chip tone={STATUS_TONE[status] ?? 'gray'}>{t(status)}</Chip>;
}

export async function MaintenanceWhatsApp({
  phone,
  name,
  ticketNumber,
  issueTypeLabel,
  compact = false
}: {
  phone: string | null;
  name: string;
  ticketNumber: string;
  issueTypeLabel: string;
  compact?: boolean;
}) {
  const t = await getTranslations('maintenance');
  if (!phone) {
    return <span className={compact ? 'text-xs text-muted' : 'text-sm text-muted'}>{t('noPhone')}</span>;
  }
  const message = ticketWhatsAppMessage({ name, ticketNumber, issueTypeLabel });
  return (
    <a
      href={whatsAppLink(phone, message)}
      target="_blank"
      rel="noopener noreferrer"
      className={compact ? 'btn-success !min-h-9 !px-3 !py-1.5 !text-xs' : 'btn-success'}
    >
      <IconWhatsApp className="h-4 w-4" />
      {t('actions.whatsapp')}
    </a>
  );
}
