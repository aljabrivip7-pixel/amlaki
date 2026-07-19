import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Chip, KpiCard, PageHeader } from '@/components/ui';
import { addMonths, formatDate, toDateInputValue } from '@/lib/dates';
import { requireAdmin } from '@/server/auth/guards';
import { getAdminStats, listPlans } from '@/server/services/admin-service';
import { RenewForm } from './renew-form';

export default async function AdminDashboard({
  searchParams
}: {
  searchParams: { renewed?: string };
}) {
  await requireAdmin();
  const t = await getTranslations();
  const locale = await getLocale();
  const [{ counts, expiringSoon }, plans] = await Promise.all([getAdminStats(), listPlans()]);
  const planOptions = plans.map((p) => ({
    id: p.id,
    label: locale === 'ar' ? p.nameAr : p.nameEn
  }));

  return (
    <div className="space-y-5">
      <PageHeader title={t('admin.dashboard.title')} />
      {searchParams.renewed ? (
        <div className="banner-green" role="status">
          {t('admin.renew.done')}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard label={t('admin.dashboard.total')} value={counts.total} />
        <KpiCard label={t('admin.dashboard.active')} value={counts.active} tone="green" />
        <KpiCard label={t('admin.dashboard.trial')} value={counts.trial} />
        <KpiCard
          label={t('admin.dashboard.grace')}
          value={counts.grace}
          tone={counts.grace > 0 ? 'amber' : 'default'}
        />
        <KpiCard
          label={t('admin.dashboard.frozen')}
          value={counts.frozen}
          tone={counts.frozen > 0 ? 'red' : 'default'}
        />
      </div>

      <section>
        <h2 className="mb-2 text-lg font-bold text-navy-900">{t('admin.dashboard.expiringTitle')}</h2>
        {expiringSoon.length === 0 ? (
          <p className="card text-sm text-slate-500">{t('admin.dashboard.expiringEmpty')}</p>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('admin.owners.columns.name')}</th>
                  <th>{t('admin.owners.columns.plan')}</th>
                  <th>{t('admin.owners.columns.endDate')}</th>
                  <th>{t('admin.owners.columns.status')}</th>
                  <th>{t('admin.renew.title')}</th>
                </tr>
              </thead>
              <tbody>
                {expiringSoon.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/admin/owners/${o.id}`} className="font-medium text-navy-800 hover:underline">
                        {o.user.name}
                      </Link>
                      <p className="text-xs text-slate-500" dir="ltr">
                        {o.user.email}
                      </p>
                    </td>
                    <td>
                      {o.subscription
                        ? locale === 'ar'
                          ? o.subscription.plan.nameAr
                          : o.subscription.plan.nameEn
                        : '—'}
                    </td>
                    <td>{o.subscription ? formatDate(o.subscription.endDate, locale) : '—'}</td>
                    <td>
                      <Chip
                        tone={
                          o.effectiveStatus === 'GRACE'
                            ? 'amber'
                            : o.effectiveStatus === 'FROZEN'
                              ? 'red'
                              : 'green'
                        }
                      >
                        {t(`subscription.statuses.${o.effectiveStatus}`)}
                      </Chip>
                    </td>
                    <td>
                      {o.subscription ? (
                        <RenewForm
                          ownerId={o.id}
                          plans={planOptions}
                          defaultPlanId={o.subscription.planId}
                          defaultEndDate={toDateInputValue(
                            addMonths(
                              o.subscription.endDate > new Date() ? o.subscription.endDate : new Date(),
                              1
                            )
                          )}
                          backTo="dashboard"
                          compact
                        />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
