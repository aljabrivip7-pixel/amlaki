'use client';

import { useTranslations } from 'next-intl';
import { IconAlertTriangle } from '@/components/icons';

export default function OwnerError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('errors');
  return (
    <div className="card mx-auto max-w-md py-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-warning-soft text-warning">
        <IconAlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="mt-3 text-lg font-bold text-ink-900">{t('pageTitle')}</h1>
      <p className="mt-1 text-sm text-muted">{t('pageBody')}</p>
      <button type="button" onClick={reset} className="btn-primary mt-5">
        {t('retry')}
      </button>
    </div>
  );
}
