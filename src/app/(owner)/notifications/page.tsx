import { getTranslations } from 'next-intl/server';
import { notificationText } from '@/components/notification-text';
import { PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { markAllReadAction } from '@/server/actions/notification-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { listNotifications } from '@/server/services/notification-service';

const TYPE_ICONS: Record<string, string> = {
  RENT_DUE_SOON: '⏰',
  RENT_LATE: '🔴',
  LEASE_EXPIRING: '📄',
  CHEQUE_DUE: '🏦',
  SUBSCRIPTION_EXPIRING: '⚠️'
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
        <p className="card text-sm text-slate-500">{t('empty')}</p>
      ) : (
        <ul className="space-y-2">
          {rendered.map(({ n, text }) => (
            <li
              key={n.id}
              className={`card flex items-start gap-3 ${n.readAt ? 'opacity-70' : 'border-navy-200'}`}
            >
              <span className="text-xl" aria-hidden>
                {TYPE_ICONS[n.type] ?? '🔔'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-navy-900">{text.title}</p>
                <p className="mt-0.5 text-sm text-slate-600">{text.body}</p>
                <p className="mt-1 text-xs text-slate-400">{formatDate(n.createdAt, locale)}</p>
              </div>
              {!n.readAt ? <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-navy-600" /> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
