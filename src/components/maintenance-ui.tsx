// Server-safe maintenance badges + WhatsApp action. Status is never conveyed
// by color alone — every badge carries a text label.

import { getTranslations } from 'next-intl/server';
import { ticketWhatsAppMessage } from '@/lib/maintenance';
import { whatsAppLink } from '@/lib/phone';
import { IconWhatsApp } from './icons';
import { Chip, type ChipTone } from './ui';

const STATUS_TONE: Record<string, ChipTone> = {
  new: 'navy',
  under_review: 'amber',
  assigned: 'navy',
  appointment_scheduled: 'navy',
  waiting_for_tenant: 'amber',
  waiting_for_approval: 'amber',
  waiting_for_parts: 'amber',
  in_progress: 'navy',
  completed: 'green',
  closed: 'gray',
  cancelled: 'gray'
};

const LINKING_TONE: Record<string, ChipTone> = {
  linked: 'green',
  partially_linked: 'amber',
  needs_review: 'red',
  unlinked: 'gray'
};

const PRIORITY_TONE: Record<string, ChipTone> = {
  normal: 'gray',
  urgent: 'amber',
  emergency: 'red'
};

export async function StatusBadge({ status }: { status: string }) {
  const t = await getTranslations('maintenance.statuses');
  return <Chip tone={STATUS_TONE[status] ?? 'gray'}>{t(status)}</Chip>;
}

export async function LinkingBadge({ linkingStatus }: { linkingStatus: string }) {
  const t = await getTranslations('maintenance.linking');
  return <Chip tone={LINKING_TONE[linkingStatus] ?? 'gray'}>{t(linkingStatus)}</Chip>;
}

export async function PriorityBadge({ priority }: { priority: string }) {
  const t = await getTranslations('maintenance.priorities');
  return <Chip tone={PRIORITY_TONE[priority] ?? 'gray'}>{t(priority)}</Chip>;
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
    return (
      <span className={compact ? 'text-xs text-muted' : 'text-sm text-muted'}>
        {t('noPhone')}
      </span>
    );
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
