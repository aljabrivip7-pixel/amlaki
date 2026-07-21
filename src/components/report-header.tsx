// Print-friendly report header. Hidden on screen chrome duplication is avoided
// by showing a compact on-screen version and an expanded print-only block.

import { getLocale, getTranslations } from 'next-intl/server';

export async function ReportHeader({
  title,
  buildingName,
  wilayat,
  ownerName,
  periodLabel
}: {
  title: string;
  buildingName: string;
  wilayat?: string;
  ownerName: string;
  periodLabel: string;
}) {
  const locale = await getLocale();
  const t = await getTranslations('reports');
  const generated = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-OM-u-nu-latn-ca-gregory' : 'en-GB',
    { dateStyle: 'medium' }
  ).format(new Date());

  return (
    <div className="mb-1 border-b border-line pb-4">
      {/* Print-only brand line */}
      <p className="hidden text-sm font-bold text-ink-900 print:block">{t('brand')}</p>
      <h1 className="text-xl font-bold text-ink-900 sm:text-2xl">{title}</h1>
      <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:max-w-xl">
        <dt className="text-muted">{t('header.building')}</dt>
        <dd className="font-medium text-ink-900">
          {buildingName}
          {wilayat ? ` — ${wilayat}` : ''}
        </dd>
        <dt className="text-muted">{t('header.owner')}</dt>
        <dd className="font-medium text-ink-900">{ownerName}</dd>
        <dt className="text-muted">{t('header.period')}</dt>
        <dd className="font-medium text-ink-900">{periodLabel}</dd>
        <dt className="text-muted">{t('header.generated')}</dt>
        <dd className="font-medium text-ink-900">{generated}</dd>
      </dl>
    </div>
  );
}
