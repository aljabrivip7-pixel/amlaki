import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import {
  IconAlertCircle,
  IconBell,
  IconCalendar,
  IconClock,
  IconReceipt,
  IconWrench
} from '@/components/icons';
import { notificationText } from '@/components/notification-text';
import { PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { markAllReadAction } from '@/server/actions/notification-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { listNotifications } from '@/server/services/notification-service';

const TYPE_ICONS: Record<string, ReactNode> = {
  RENT_DUE_SOON: <IconClock className="h-5 w-5 text-warning" />,
  RENT_LATE: <IconAlertCircle className="h-5 w-5 text-danger" />,
  LEASE_EXPIRING: <IconCalendar className="h-5 w-5 text-warning" />,
  CHEQUE_DUE: <IconReceipt className="h-5 w-5 text-info" />,
  SUBSCRIPTION_EXPIRING: <IconAlertCircle className="h-5 w-5 text-warning" />,
  MAINTENANCE_NEW: <IconWrench className="h-5 w-5 text-info" />,
  MAINTENANCE_NEEDS_REVIEW: <IconWrench className="h-5 w-5 text-warning" />
};

export default async function NotificationsPage() {
  const ctx = await requireOwnerContext();
  const t = await getTranslations('notifications');
  const locale = ctx.user.locale;
  const notifications = await listNotifications(ctx.user.id);
  const hasUnread = notifications.some((n) => n.readAt === null);
  const rendered = await Promise.all(
    notifications.map(async (n) => ({ n, text: await notificationText(n) }))
  );

  return (
    <div>
      <PageHeader
        title={t('title')}
        action={
          hasUnread ? (
            <form action={markAllReadAction} className="no-print">
              <button type="submit" className="btn-secondary">
                {t('markAllRead')}
              </button>
            </form>
          ) : undefined
        }
      />
      {rendered.length === 0 ? (
        <p className="card text-sm text-muted">{t('empty')}</p>
      ) : (
        <ul className="space-y-2">
          {rendered.map(({ n, text }) => (
            <li
              key={n.id}
              className={`card flex items-start gap-3 ${n.readAt ? 'opacity-70' : 'border-sand'}`}
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ivory">
                {TYPE_ICONS[n.type] ?? <IconBell className="h-5 w-5 text-ink-500" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink-900">{text.title}</p>
                <p className="mt-0.5 text-sm text-ink-600">{text.body}</p>
                <p className="mt-1 text-xs text-ink-400">{formatDate(n.createdAt, locale)}</p>
              </div>
              {!n.readAt ? <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-bronze-500" /> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
