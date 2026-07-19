import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { LangSwitcher } from '@/components/lang-switcher';

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations();
  return (
    <div className="min-h-screen">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/login" className="text-lg font-bold tracking-tight">
            {t('app.name')}
          </Link>
          <LangSwitcher />
        </div>
      </header>
      <main className="mx-auto flex max-w-md flex-col px-4 py-10">{children}</main>
    </div>
  );
}
