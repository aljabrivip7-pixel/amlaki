import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { NotificationBell } from '@/components/bell';
import { LangSwitcher } from '@/components/lang-switcher';
import { BottomNav, TopNav } from '@/components/nav-links';
import { formatDate } from '@/lib/dates';
import { daysUntilEnd, isExpiringSoon } from '@/lib/subscription';
import { logoutAction } from '@/server/actions/auth-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { generateOwnerNotifications } from '@/server/services/notification-service';

export default async function OwnerLayout({ children }: { children: ReactNode }) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;

  // Lazy lifecycle check (throttled) — keeps notifications fresh without cron
  if (ctx.effectiveStatus !== 'FROZEN') {
    await generateOwnerNotifications(ctx).catch((e) =>
      console.error('notification generation failed', e)
    );
  }

  const navItems = [
    { href: '/', label: t('nav.dashboard'), icon: '🏠' },
    { href: '/buildings', label: t('nav.buildings'), icon: '🏢' },
    { href: '/tenants', label: t('nav.tenants'), icon: '👥' },
    { href: '/payments', label: t('nav.payments'), icon: '💰' },
    { href: '/reports', label: t('nav.reports'), icon: '📊' }
  ];

  const endDateStr = formatDate(ctx.subscription.endDate, locale);

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <header className="no-print sticky top-0 z-40 bg-navy-900 text-white shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-lg font-bold tracking-tight">
              {t('app.name')}
            </Link>
            <TopNav items={[...navItems.slice(1), { href: '/settings', label: t('nav.settings'), icon: '⚙️' }]} />
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell userId={ctx.user.id} />
            <LangSwitcher />
            <Link
              href="/settings"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-xl text-navy-100 hover:bg-navy-800 md:hidden"
              aria-label={t('nav.settings')}
            >
              ⚙️
            </Link>
            <form action={logoutAction} className="hidden md:block">
              <button
                type="submit"
                className="min-h-11 rounded-lg px-3 text-sm font-semibold text-navy-100 hover:bg-navy-800 hover:text-white"
              >
                {t('nav.logout')}
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        {ctx.effectiveStatus === 'FROZEN' ? (
          <FrozenScreen endDateStr={endDateStr} />
        ) : (
          <>
            {ctx.effectiveStatus === 'GRACE' ? (
              <div className="banner-red no-print mb-4" role="alert">
                <p className="font-semibold">{t('subscription.graceTitle')}</p>
                <p className="mt-1">{t('subscription.graceBody', { date: endDateStr })}</p>
                <p className="mt-1">{t('subscription.contact')}</p>
              </div>
            ) : isExpiringSoon(ctx.subscription, new Date()) ? (
              <div className="banner-amber no-print mb-4" role="status">
                <p className="font-semibold">
                  {t('subscription.expiringTitle', {
                    days: daysUntilEnd(ctx.subscription, new Date())
                  })}
                </p>
                <p className="mt-1">{t('subscription.expiringBody', { date: endDateStr })}</p>
              </div>
            ) : null}
            {children}
          </>
        )}
      </main>

      <BottomNav items={navItems} />
    </div>
  );
}

async function FrozenScreen({ endDateStr }: { endDateStr: string }) {
  const t = await getTranslations();
  return (
    <div className="card mx-auto max-w-lg py-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-3xl">
        ⏸️
      </div>
      <h1 className="mt-4 text-xl font-bold text-navy-900">{t('subscription.frozenTitle')}</h1>
      <p className="mt-2 text-sm text-slate-600">
        {t('subscription.frozenBody', { date: endDateStr })}
      </p>
      <p className="mt-2 text-sm font-medium text-slate-700">{t('subscription.contact')}</p>
      <form action={logoutAction} className="mt-6">
        <button type="submit" className="btn-secondary">
          {t('nav.logout')}
        </button>
      </form>
    </div>
  );
}
