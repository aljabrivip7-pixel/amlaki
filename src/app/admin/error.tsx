'use client';

import { useTranslations } from 'next-intl';

export default function OwnerError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('errors');
  return (
    <div className="card mx-auto max-w-md py-10 text-center">
      <p className="text-3xl" aria-hidden>
        ⚠️
      </p>
      <h1 className="mt-3 text-lg font-bold text-navy-900">{t('pageTitle')}</h1>
      <p className="mt-1 text-sm text-slate-600">{t('pageBody')}</p>
      <button type="button" onClick={reset} className="btn-primary mt-5">
        {t('retry')}
      </button>
    </div>
  );
}
