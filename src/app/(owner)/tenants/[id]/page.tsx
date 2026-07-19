import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Chip, PageHeader } from '@/components/ui';
import { formatDate, formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { whatsAppLink } from '@/lib/phone';
import { requireOwnerContext } from '@/server/auth/guards';
import { getTenantDetail } from '@/server/services/tenant-service';

export default async function TenantDetailPage({ params }: { params: { id: string } }) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const tenant = await getTenantDetail(ctx, params.id);
  const activeLease = tenant.leases.find((l) => l.status === 'ACTIVE');
  const allPayments = tenant.leases
    .flatMap((l) =>
      l.payments.map((p) => ({
        ...p,
        unitLabel: `${l.unit.building.name} — ${l.unit.unitNumber}`
      }))
    )
    .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime());

  return (
    <div className="space-y-4">
      <PageHeader
        title={tenant.fullName}
        action={
          <div className="no-print flex gap-2">
            {!activeLease ? (
              <Link href={`/leases/new?tenantId=${tenant.id}`} className="btn-primary">
                + {t('leases.add')}
              </Link>
            ) : null}
            <Link href={`/tenants/${tenant.id}/edit`} className="btn-secondary">
              {t('common.edit')}
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-bold text-navy-900">{t('tenants.infoTitle')}</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500">{t('tenants.fields.phone')}</dt>
            <dd>
              <a
                href={whatsAppLink(tenant.phone, '')}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-green-700 hover:underline"
                dir="ltr"
              >
                {tenant.phone}
              </a>
            </dd>
            <dt className="text-slate-500">{t('tenants.fields.nationality')}</dt>
            <dd className="font-medium">{tenant.nationality ?? '—'}</dd>
            <dt className="text-slate-500">{t('tenants.fields.idNumber')}</dt>
            <dd className="font-medium" dir="ltr">
              {tenant.idNumber ?? '—'}
            </dd>
            <dt className="text-slate-500">{t('tenants.fields.email')}</dt>
            <dd className="font-medium" dir="ltr">
              {tenant.email ?? '—'}
            </dd>
            <dt className="text-slate-500">{t('tenants.fields.idCopy')}</dt>
            <dd>
              {tenant.idCopyPath ? (
                <a
                  href={`/api/files/${tenant.idCopyPath}`}
                  target="_blank"
                  className="font-medium text-navy-700 hover:underline"
                >
                  {tenant.idCopyName ?? t('common.download')}
                </a>
              ) : (
                '—'
              )}
            </dd>
          </dl>
          {tenant.notes ? <p className="mt-3 text-sm text-slate-600">{tenant.notes}</p> : null}
        </section>

        <section className="card">
          <h2 className="mb-3 font-bold text-navy-900">{t('tenants.leasesTitle')}</h2>
          {tenant.leases.length === 0 ? (
            <p className="text-sm text-slate-500">{t('tenants.noLeases')}</p>
          ) : (
            <ul className="space-y-2">
              {tenant.leases.map((lease) => (
                <li key={lease.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/units/${lease.unitId}`} className="font-semibold text-navy-900 hover:underline">
                      {lease.unit.building.name} —{' '}
                      {t('units.unitLabel', { number: lease.unit.unitNumber })}
                    </Link>
                    <Chip
                      tone={
                        lease.status === 'ACTIVE' ? 'green' : lease.status === 'ENDED' ? 'gray' : 'red'
                      }
                    >
                      {t(`leases.statuses.${lease.status}`)}
                    </Chip>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(lease.startDate, locale)} → {formatDate(lease.endDate, locale)} ·{' '}
                    {formatOMR(lease.monthlyRentBaisa, locale)} / {t('common.month')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-bold text-navy-900">{t('payments.historyTitle')}</h2>
        {allPayments.length === 0 ? (
          <p className="card text-sm text-slate-500">{t('payments.emptyForTenant')}</p>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('payments.fields.period')}</th>
                  <th>{t('payments.fields.unit')}</th>
                  <th>{t('payments.fields.amount')}</th>
                  <th>{t('payments.fields.method')}</th>
                  <th>{t('payments.fields.status')}</th>
                  <th>{t('payments.fields.paidAt')}</th>
                </tr>
              </thead>
              <tbody>
                {allPayments.map((p) => (
                  <tr key={p.id}>
                    <td>{formatMonthYear(p.periodYear, p.periodMonth, locale)}</td>
                    <td>{p.unitLabel}</td>
                    <td className="font-semibold tabular-nums">{formatOMR(p.amountBaisa, locale)}</td>
                    <td>{t(`payments.methods.${p.method}`)}</td>
                    <td>
                      <Chip tone={p.status === 'PAID' ? 'green' : p.status === 'BOUNCED' ? 'red' : 'amber'}>
                        {t(`payments.statuses.${p.status}`)}
                      </Chip>
                    </td>
                    <td>{formatDate(p.paidAt, locale)}</td>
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
