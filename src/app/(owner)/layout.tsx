import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { NotificationBell } from '@/components/bell';
import {
  IconBuilding,
  IconChart,
  IconHome,
  IconLogout,
  IconPause,
  IconReceipt,
  IconSettings,
  IconUsers,
  IconWallet,
  IconWrench
} from '@/components/icons';
import { LangSwitcher } from '@/components/lang-switcher';
import { BottomNav, SidebarNav } from '@/components/nav-links';
import { formatDate } from '@/lib/dates';
import { daysUntilEnd, isExpiringSoon } from '@/lib/subscription';
import { logoutAction } from '@/server/actions/auth-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { getMaintenanceCounts } from '@/server/services/maintenance-service';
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

  // Maintenance sidebar badge = new reports + items needing manual linking
  const maint = await getMaintenanceCounts(ctx).catch(() => null);
  const maintBadge = maint ? maint.newCount + maint.needsReview : 0;

  const groups = [
    {
      items: [{ href: '/', label: t('nav.dashboard'), icon: <IconHome className="h-5 w-5" /> }]
    },
    {
      label: t('nav.groups.portfolio'),
      items: [
        { href: '/buildings', label: t('nav.buildings'), icon: <IconBuilding className="h-5 w-5" /> },
        { href: '/tenants', label: t('nav.tenants'), icon: <IconUsers className="h-5 w-5" /> }
      ]
    },
    {
      label: t('nav.groups.finance'),
      items: [
        { href: '/payments', label: t('nav.payments'), icon: <IconWallet className="h-5 w-5" /> },
        {
          href: '/payments/cheques',
          label: t('payments.chequesTitle'),
          icon: <IconReceipt className="h-5 w-5" />
        },
        { href: '/reports', label: t('nav.reports'), icon: <IconChart className="h-5 w-5" /> }
      ]
    },
    {
      label: t('nav.groups.operations'),
      items: [
        {
          href: '/maintenance',
          label: t('nav.maintenance'),
          icon: <IconWrench className="h-5 w-5" />,
          badge: maintBadge
        }
      ]
    },
    {
      label: t('nav.groups.account'),
      items: [
        { href: '/settings', label: t('nav.settings'), icon: <IconSettings className="h-5 w-5" /> }
      ]
    }
  ];

  const bottomItems = [
    { href: '/', label: t('nav.dashboard'), icon: <IconHome className="h-5 w-5" /> },
    { href: '/buildings', label: t('nav.buildings'), icon: <IconBuilding className="h-5 w-5" /> },
    {
      href: '/maintenance',
      label: t('nav.maintenance'),
      icon: <IconWrench className="h-5 w-5" />,
      badge: maintBadge
    },
    { href: '/payments', label: t('nav.payments'), icon: <IconWallet className="h-5 w-5" /> },
    { href: '/reports', label: t('nav.reports'), icon: <IconChart className="h-5 w-5" /> }
  ];

  const endDateStr = formatDate(ctx.subscription.endDate, locale);
  const todayStr = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-OM-u-nu-latn-ca-gregory' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
  ).format(new Date());

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 start-0 z-40 hidden w-[var(--sidebar-w)] flex-col bg-ink-900 md:flex">
        <Link href="/" className="flex h-[var(--header-h)] shrink-0 items-center gap-3 border-b border-white/10 px-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-bronze-500 text-white">
            <IconBuilding className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-base font-bold leading-tight text-white">{t('app.name')}</span>
            <span className="block text-[11px] leading-tight text-ink-400">{t('app.subtitle')}</span>
          </span>
        </Link>
        <SidebarNav groups={groups} />
        <div className="shrink-0 space-y-1 border-t border-white/10 p-3">
          <LangSwitcher variant="dark" />
          <div className="flex items-center gap-3 rounded-control px-3 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-sm font-bold text-ink-900">
              {ctx.user.name.trim().charAt(0)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">{ctx.user.name}</span>
              <span className="block truncate text-[11px] text-ink-400" dir="ltr">
                {ctx.user.email}
              </span>
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex h-10 w-10 items-center justify-center rounded-control text-ink-400 transition-colors duration-150 hover:bg-white/5 hover:text-white"
                aria-label={t('nav.logout')}
                title={t('nav.logout')}
              >
                <IconLogout className="h-5 w-5 rtl:-scale-x-100" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="app-content md:ms-[var(--sidebar-w)]">
        {/* Header */}
        <header className="no-print sticky top-0 z-30 flex h-[var(--header-h)] items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 md:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900 text-white">
              <IconBuilding className="h-[18px] w-[18px]" />
            </span>
            <span className="text-base font-bold text-ink-900">{t('app.name')}</span>
          </Link>
          <p className="hidden text-sm text-muted md:block">{todayStr}</p>
          <div className="flex items-center gap-1">
            <NotificationBell userId={ctx.user.id} />
            <span className="md:hidden">
              <LangSwitcher variant="light" />
            </span>
            <Link
              href="/settings"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-control text-ink-600 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900 md:hidden"
              aria-label={t('nav.settings')}
            >
              <IconSettings className="h-[22px] w-[22px]" />
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 md:pb-10 lg:px-8">
          {ctx.effectiveStatus === 'FROZEN' ? (
            <FrozenScreen endDateStr={endDateStr} />
          ) : (
            <>
              {ctx.effectiveStatus === 'GRACE' ? (
                <div className="banner-red no-print mb-5" role="alert">
                  <p className="font-semibold">{t('subscription.graceTitle')}</p>
                  <p className="mt-1">{t('subscription.graceBody', { date: endDateStr })}</p>
                  <p className="mt-1">{t('subscription.contact')}</p>
                </div>
              ) : isExpiringSoon(ctx.subscription, new Date()) ? (
                <div className="banner-amber no-print mb-5" role="status">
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
      </div>

      <BottomNav items={bottomItems} />
    </div>
  );
}

async function FrozenScreen({ endDateStr }: { endDateStr: string }) {
  const t = await getTranslations();
  return (
    <div className="card mx-auto max-w-lg py-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
        <IconPause className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-ink-900">{t('subscription.frozenTitle')}</h1>
      <p className="mt-2 text-sm text-muted">{t('subscription.frozenBody', { date: endDateStr })}</p>
      <p className="mt-2 text-sm font-medium text-ink-700">{t('subscription.contact')}</p>
      <form action={logoutAction} className="mt-6">
        <button type="submit" className="btn-secondary">
          {t('nav.logout')}
        </button>
      </form>
    </div>
  );
}
