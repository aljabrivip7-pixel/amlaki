// Notification bell: unread badge + no-JS <details> dropdown with the latest
// items; links to the full /notifications page. Styled for the light header.

import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { db } from '@/server/db';
import { IconBell } from './icons';
import { notificationText } from './notification-text';

export async function NotificationBell({ userId }: { userId: string }) {
  const t = await getTranslations('notifications');
  const [unread, recent] = await Promise.all([
    db.notification.count({ where: { userId, readAt: null } }),
    db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5
    })
  ]);
  const rendered = await Promise.all(
    recent.map(async (n) => ({ id: n.id, read: n.readAt !== null, ...(await notificationText(n)) }))
  );

  return (
    <details className="group relative">
      <summary
        className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-control text-ink-600 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900 [&::-webkit-details-marker]:hidden"
        aria-label={t('title')}
      >
        <span className="relative">
          <IconBell className="h-[22px] w-[22px]" />
          {unread > 0 ? (
            <span className="absolute -end-2.5 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
              {unread > 99 ? '99+' : unread}
            </span>
          ) : null}
        </span>
      </summary>
      <div className="absolute end-0 z-50 mt-2 w-80 max-w-[90vw] rounded-card border border-line bg-white p-2 shadow-raised">
        {rendered.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted">{t('empty')}</p>
        ) : (
          <ul className="divide-y divide-line/60">
            {rendered.map((n) => (
              <li key={n.id} className={`px-3 py-2.5 ${n.read ? 'opacity-60' : ''}`}>
                <p className="text-sm font-semibold text-ink-900">{n.title}</p>
                <p className="mt-0.5 text-xs text-muted">{n.body}</p>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/notifications"
          className="mt-1 block rounded-control px-3 py-2 text-center text-sm font-semibold text-bronze-600 transition-colors duration-150 hover:bg-bronze-50"
        >
          {t('viewAll')}
        </Link>
      </div>
    </details>
  );
}
