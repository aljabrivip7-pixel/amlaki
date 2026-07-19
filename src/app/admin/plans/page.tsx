import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Chip, PageHeader } from '@/components/ui';
import { formatOMR } from '@/lib/money';
import { requireAdmin } from '@/server/auth/guards';
import { listPlans } from '@/server/services/admin-service';

export default async function AdminPlansPage() {
  await requireAdmin();
  const t = await getTranslations();
  const locale = await getLocale();
  const plans = await listPlans(true);

  return (
    <div>
      <PageHeader
        title={t('admin.plans.title')}
        action={
          <Link href="/admin/plans/new" className="btn-primary">
            + {t('admin.plans.add')}
          </Link>
        }
      />
      <div className="table-wrap">
        <table className="table-base">
          <thead>
            <tr>
              <th>{t('admin.plans.columns.name')}</th>
              <th>{t('admin.plans.columns.price')}</th>
              <th>{t('admin.plans.columns.maxBuildings')}</th>
              <th>{t('admin.plans.columns.maxUnits')}</th>
              <th>{t('admin.plans.columns.status')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {plans.map((p) => (
              <tr key={p.id}>
                <td>
                  <span className="font-medium">{locale === 'ar' ? p.nameAr : p.nameEn}</span>
                  <span className="ms-2 text-xs text-slate-400" dir="ltr">
                    {p.code}
                  </span>
                </td>
                <td className="tabular-nums">{formatOMR(p.monthlyPriceBaisa, locale)}</td>
                <td>{p.maxBuildings ?? t('settings.unlimited')}</td>
                <td>{p.maxUnits ?? t('settings.unlimited')}</td>
                <td>
                  {p.active ? (
                    <Chip tone="green">{t('admin.plans.active')}</Chip>
                  ) : (
                    <Chip tone="gray">{t('admin.plans.inactive')}</Chip>
                  )}
                </td>
                <td>
                  <Link href={`/admin/plans/${p.id}/edit`} className="font-medium text-navy-700 hover:underline">
                    {t('common.edit')}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
