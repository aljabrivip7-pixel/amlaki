import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Chip, PageHeader } from '@/components/ui';
import { formatDate, formatMonthYear } from '@/lib/dates';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '@/lib/enums';
import { formatOMR } from '@/lib/money';
import { requireOwnerContext } from '@/server/auth/guards';
import { listBuildings } from '@/server/services/building-service';
import { listPayments } from '@/server/services/payment-service';

export default async function PaymentsPage({
  searchParams
}: {
  searchParams: { building?: string; month?: string; status?: string; method?: string; saved?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const buildings = await listBuildings(ctx);

  let year: number | undefined;
  let month: number | undefined;
  if (searchParams.month && /^\d{4}-\d{2}$/.test(searchParams.month)) {
    const [y, m] = searchParams.month.split('-');
    year = parseInt(y ?? '', 10);
    month = parseInt(m ?? '', 10);
  }
  const status = PAYMENT_STATUSES.includes(searchParams.status as never)
    ? searchParams.status
    : undefined;
  const method = PAYMENT_METHODS.includes(searchParams.method as never)
    ? searchParams.method
    : undefined;
  const buildingId = buildings.some((b) => b.id === searchParams.building)
    ? searchParams.building
    : undefined;

  const payments = await listPayments(ctx, { buildingId, year, month, status, method });
  const total = payments
    .filter((p) => p.status === 'PAID')
    .reduce((s, p) => s + p.amountBaisa, 0);

  return (
    <div>
      <PageHeader
        title={t('payments.title')}
        action={
          <div className="no-print flex gap-2">
            <Link href="/payments/cheques" className="btn-secondary">
              {t('payments.chequesTitle')}
            </Link>
            <Link href="/payments/new" className="btn-primary">
              + {t('payments.record')}
            </Link>
          </div>
        }
      />

      {searchParams.saved ? (
        <div className="banner-green mb-4" role="status">
          {t('payments.savedNote')}
        </div>
      ) : null}

      {/* Filters */}
      <form className="no-print mb-4 grid grid-cols-2 gap-2 md:grid-cols-5" action="/payments" method="get">
        <select name="building" className="input" defaultValue={buildingId ?? ''}>
          <option value="">{t('payments.filters.allBuildings')}</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <input type="month" name="month" className="input" defaultValue={searchParams.month ?? ''} />
        <select name="status" className="input" defaultValue={status ?? ''}>
          <option value="">{t('payments.filters.allStatuses')}</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`payments.statuses.${s}`)}
            </option>
          ))}
        </select>
        <select name="method" className="input" defaultValue={method ?? ''}>
          <option value="">{t('payments.filters.allMethods')}</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {t(`payments.methods.${m}`)}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-secondary">
          {t('common.filter')}
        </button>
      </form>

      {payments.length === 0 ? (
        <p className="card text-sm text-slate-500">{t('payments.empty')}</p>
      ) : (
        <>
          <p className="mb-2 text-sm text-slate-600">
            {t('payments.totalShown', { amount: formatOMR(total, locale), count: payments.length })}
          </p>
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('payments.fields.tenant')}</th>
                  <th>{t('payments.fields.unit')}</th>
                  <th>{t('payments.fields.period')}</th>
                  <th>{t('payments.fields.amount')}</th>
                  <th>{t('payments.fields.method')}</th>
                  <th>{t('payments.fields.status')}</th>
                  <th>{t('payments.fields.paidAt')}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">
                      <Link href={`/tenants/${p.lease.tenant.id}`} className="hover:underline">
                        {p.lease.tenant.fullName}
                      </Link>
                    </td>
                    <td>
                      <Link href={`/units/${p.lease.unit.id}`} className="hover:underline">
                        {p.lease.unit.building.name} — {p.lease.unit.unitNumber}
                      </Link>
                    </td>
                    <td>{formatMonthYear(p.periodYear, p.periodMonth, locale)}</td>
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
        </>
      )}
    </div>
  );
}
