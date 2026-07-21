// Premium split-screen auth shell: form panel + villa photograph with a
// dark-to-transparent overlay and a short welcome message. With dir=rtl the
// flex order flips automatically (AR: form on the right, image on the left).

import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { IconBuilding } from '@/components/icons';
import { LangSwitcher } from '@/components/lang-switcher';

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations();
  return (
    <div className="flex min-h-screen">
      {/* Form panel */}
      <div className="flex w-full flex-col bg-ivory lg:w-[46%] lg:min-w-[480px]">
        <header className="flex h-[var(--header-h)] items-center justify-between px-5 sm:px-8">
          <Link href="/login" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-900 text-white">
              <IconBuilding className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-base font-bold leading-tight text-ink-900">
                {t('app.name')}
              </span>
              <span className="block text-[11px] leading-tight text-muted">{t('app.subtitle')}</span>
            </span>
          </Link>
          <LangSwitcher variant="light" />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10 sm:px-8">
          {children}
        </main>
        <footer className="px-5 py-4 text-center text-xs text-muted sm:px-8">
          {t('app.tagline')}
        </footer>
      </div>

      {/* Photograph panel (desktop only) */}
      <div className="relative hidden flex-1 lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/villa-hero.webp"
          alt=""
          width={1100}
          height={1400}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-ink-950/25 to-ink-950/10" />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-14">
          <p className="text-2xl font-bold leading-snug text-white xl:text-3xl">
            {t('auth.hero.title')}
          </p>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-white/85 xl:text-base">
            {t('auth.hero.body')}
          </p>
          <div className="mt-5 h-0.5 w-14 rounded-full bg-bronze-400" />
        </div>
      </div>
    </div>
  );
}
