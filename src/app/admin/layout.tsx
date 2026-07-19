import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { LangSwitcher } from '@/components/lang-switcher';
import { BottomNav, TopNav } from '@/components/nav-links';
import { logoutAction } from '@/server/actions/auth-actions';
import { requireAdmin } from '@/server/auth/guards';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const t = await getTranslations();

  const navItems = [
    { href: '/admin', label: t('nav.dashboard'), icon: '🏠' },
    { href: '/admin/owners', label: t('admin.nav.owners'), icon: '👥' },
    { href: '/admin/plans', label: t('admin.nav.plans'), icon: '📦' },
    { href: '/admin/audit', label: t('admin.nav.audit'), icon: '📜' }
  ];

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <header className="sticky top-0 z-40 bg-navy-950 text-white shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-lg font-bold tracking-tight">
              {t('app.name')}
              <span className="ms-2 rounded bg-navy-700 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                {t('admin.badge')}
              </span>
            </Link>
            <TopNav items={navItems.slice(1)} />
          </div>
          <div className="flex items-center gap-1">
            <LangSwitcher />
            <form action={logoutAction}>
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
      <main className="mx-auto max-w-6xl px-4 py-5">{children}</main>
      <BottomNav items={navItems} />
    </div>
  );
}
