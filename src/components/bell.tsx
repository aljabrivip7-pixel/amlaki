// Notification bell: unread badge + no-JS <details> dropdown with the latest
// items; links to the full /notifications page.

import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { db } from '@/server/db';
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
        className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-lg text-navy-100 hover:bg-navy-800 hover:text-white [&::-webkit-details-marker]:hidden"
        aria-label={t('title')}
      >
        <span className="relative text-xl" aria-hidden>
          🔔
          {unread > 0 ? (
            <span className="absolute -end-2 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
              {unread > 99 ? '99+' : unread}
            </span>
          ) : null}
        </span>
      </summary>
      <div className="absolute end-0 z-50 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
        {rendered.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-slate-500">{t('empty')}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rendered.map((n) => (
              <li key={n.id} className={`px-3 py-2.5 ${n.read ? 'opacity-60' : ''}`}>
                <p className="text-sm font-semibold text-navy-900">{n.title}</p>
                <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/notifications"
          className="mt-1 block rounded-lg px-3 py-2 text-center text-sm font-semibold text-navy-800 hover:bg-navy-50"
        >
          {t('viewAll')}
        </Link>
      </div>
    </details>
  );
}
