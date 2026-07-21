import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import {
  IconFileText,
  IconHome,
  IconLogout,
  IconPackage,
  IconShield,
  IconUsers
} from '@/components/icons';
import { LangSwitcher } from '@/components/lang-switcher';
import { BottomNav, SidebarNav } from '@/components/nav-links';
import { logoutAction } from '@/server/actions/auth-actions';
import { requireAdmin } from '@/server/auth/guards';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const t = await getTranslations();

  const items = [
    { href: '/admin', label: t('nav.dashboard'), icon: <IconHome className="h-5 w-5" /> },
    { href: '/admin/owners', label: t('admin.nav.owners'), icon: <IconUsers className="h-5 w-5" /> },
    { href: '/admin/plans', label: t('admin.nav.plans'), icon: <IconPackage className="h-5 w-5" /> },
    { href: '/admin/audit', label: t('admin.nav.audit'), icon: <IconFileText className="h-5 w-5" /> }
  ];

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 start-0 z-40 hidden w-[var(--sidebar-w)] flex-col bg-ink-950 md:flex">
        <Link
          href="/admin"
          className="flex h-[var(--header-h)] shrink-0 items-center gap-3 border-b border-white/10 px-5"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-bronze-500 text-white">
            <IconShield className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-base font-bold leading-tight text-white">{t('app.name')}</span>
            <span className="block text-[11px] leading-tight text-ink-400">{t('admin.badge')}</span>
          </span>
        </Link>
        <SidebarNav groups={[{ items }]} />
        <div className="shrink-0 space-y-1 border-t border-white/10 p-3">
          <LangSwitcher variant="dark" />
          <div className="flex items-center gap-3 rounded-control px-3 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-sm font-bold text-ink-900">
              {admin.name.trim().charAt(0)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">{admin.name}</span>
              <span className="block truncate text-[11px] text-ink-400" dir="ltr">
                {admin.email}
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
        <header className="no-print sticky top-0 z-30 flex h-[var(--header-h)] items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5 md:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-950 text-white">
              <IconShield className="h-[18px] w-[18px]" />
            </span>
            <span className="text-base font-bold text-ink-900">{t('app.name')}</span>
          </Link>
          <span className="hidden items-center gap-2 text-sm text-muted md:flex">
            <IconShield className="h-4 w-4 text-bronze-500" />
            {t('admin.badge')}
          </span>
          <div className="flex items-center gap-1 md:hidden">
            <LangSwitcher variant="light" />
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex min-h-11 min-w-11 items-center justify-center rounded-control text-ink-600 transition-colors duration-150 hover:bg-ink-100"
                aria-label={t('nav.logout')}
              >
                <IconLogout className="h-5 w-5 rtl:-scale-x-100" />
              </button>
            </form>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 md:pb-10 lg:px-8">{children}</main>
      </div>

      <BottomNav items={items} />
    </div>
  );
}
