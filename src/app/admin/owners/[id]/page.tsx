import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { ActionButton } from '@/components/action-button';
import { Chip, PageHeader } from '@/components/ui';
import { addMonths, formatDate, toDateInputValue } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { setOwnerStatusAction } from '@/server/actions/admin-actions';
import { requireAdmin } from '@/server/auth/guards';
import { getOwnerAdminDetail, listPlans } from '@/server/services/admin-service';
import { RenewForm } from '../../renew-form';

export default async function AdminOwnerDetailPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { renewed?: string; saved?: string };
}) {
  await requireAdmin();
  const t = await getTranslations();
  const locale = await getLocale();
  const [owner, plans] = await Promise.all([getOwnerAdminDetail(params.id), listPlans()]);
  const sub = owner.subscription;
  const suspended = owner.user.status === 'SUSPENDED';

  return (
    <div className="space-y-4">
      <PageHeader
        title={owner.user.name}
        action={
          <Link href={`/admin/owners/${owner.id}/edit`} className="btn-secondary">
            {t('common.edit')}
          </Link>
        }
      />
      {searchParams.renewed ? (
        <div className="banner-green" role="status">
          {t('admin.renew.done')}
        </div>
      ) : null}
      {searchParams.saved ? (
        <div className="banner-green" role="status">
          {t('settings.saved')}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-bold text-navy-900">{t('admin.owners.accountTitle')}</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500">{t('auth.fields.email')}</dt>
            <dd className="font-medium" dir="ltr">
              {owner.user.email}
            </dd>
            <dt className="text-slate-500">{t('auth.fields.phone')}</dt>
            <dd className="font-medium" dir="ltr">
              {owner.user.phone ?? '—'}
            </dd>
            <dt className="text-slate-500">{t('admin.owners.columns.signup')}</dt>
            <dd className="font-medium">{formatDate(owner.createdAt, locale)}</dd>
            <dt className="text-slate-500">{t('admin.owners.accountStatus')}</dt>
            <dd>
              {suspended ? (
                <Chip tone="red">{t('admin.owners.suspended')}</Chip>
              ) : (
                <Chip tone="green">{t('admin.owners.activeAccount')}</Chip>
              )}
            </dd>
            <dt className="text-slate-500">{t('admin.owners.dataSummary')}</dt>
            <dd className="font-medium">
              {t('admin.owners.dataSummaryValue', {
                buildings: owner.buildings.length,
                units: owner.buildings.reduce((s, b) => s + b._count.units, 0),
                tenants: owner._count.tenants
              })}
            </dd>
          </dl>
          <div className="mt-4">
            <ActionButton
              action={setOwnerStatusAction}
              fields={{
                userId: owner.userId,
                ownerId: owner.id,
                status: suspended ? 'ACTIVE' : 'SUSPENDED'
              }}
              label={suspended ? t('admin.owners.reactivate') : t('admin.owners.suspend')}
              confirmText={suspended ? undefined : t('admin.owners.suspendConfirm')}
              className={suspended ? 'btn-success' : 'btn-danger'}
            />
          </div>
        </section>

        <section className="card">
          <h2 className="mb-3 font-bold text-navy-900">{t('settings.subscriptionTitle')}</h2>
          {!sub ? (
            <p className="text-sm text-slate-500">—</p>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-slate-500">{t('settings.plan')}</dt>
                <dd className="font-medium">
                  {locale === 'ar' ? sub.plan.nameAr : sub.plan.nameEn}
                  <span className="ms-2 text-xs text-slate-500">
                    {formatOMR(sub.plan.monthlyPriceBaisa, locale)} / {t('common.month')}
                  </span>
                </dd>
                <dt className="text-slate-500">{t('admin.owners.subPeriod')}</dt>
                <dd className="font-medium">
                  {formatDate(sub.startDate, locale)} → {formatDate(sub.endDate, locale)}
                </dd>
                <dt className="text-slate-500">{t('settings.status')}</dt>
                <dd>
                  <Chip
                    tone={
                      owner.effectiveStatus === 'GRACE'
                        ? 'amber'
                        : owner.effectiveStatus === 'FROZEN'
                          ? 'red'
                          : 'green'
                    }
                  >
                    {t(`subscription.statuses.${owner.effectiveStatus}`)}
                  </Chip>
                </dd>
              </dl>
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="mb-2 text-sm font-semibold text-navy-900">{t('admin.renew.title')}</p>
                <RenewForm
                  ownerId={owner.id}
                  plans={plans.map((p) => ({
                    id: p.id,
                    label: locale === 'ar' ? p.nameAr : p.nameEn
                  }))}
                  defaultPlanId={sub.planId}
                  defaultEndDate={toDateInputValue(
                    addMonths(sub.endDate > new Date() ? sub.endDate : new Date(), 1)
                  )}
                  backTo="detail"
                />
              </div>
            </>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="mb-3 font-bold text-navy-900">{t('admin.owners.buildingsTitle')}</h2>
        {owner.buildings.length === 0 ? (
          <p className="text-sm text-slate-500">{t('admin.owners.noBuildings')}</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {owner.buildings.map((b) => (
              <li key={b.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                <p className="font-semibold text-navy-900">{b.name}</p>
                <p className="text-xs text-slate-500">
                  {b.wilayat} · {t('admin.owners.unitsCount', { count: b._count.units })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
