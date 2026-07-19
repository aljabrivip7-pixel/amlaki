import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Chip, EmptyState, KpiCard } from '@/components/ui';
import { WhatsAppReminder } from '@/components/whatsapp-button';
import { formatDate, formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { requireOwnerContext } from '@/server/auth/guards';
import { getOwnerDashboard, type AttentionItem } from '@/server/services/dashboard-service';
import { db } from '@/server/db';

export default async function OwnerDashboard({
  searchParams
}: {
  searchParams: { welcome?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const data = await getOwnerDashboard(ctx);
  const buildingCount = await db.building.count({ where: { ownerId: ctx.owner.id } });

  return (
    <div className="space-y-5">
      {searchParams.welcome ? (
        <div className="banner-green" role="status">
          <p className="font-semibold">{t('dashboard.welcomeTitle', { name: ctx.user.name })}</p>
          <p className="mt-1">{t('dashboard.welcomeBody')}</p>
        </div>
      ) : null}

      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          {t('dashboard.greeting', { name: ctx.user.name })}
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">{t('dashboard.subtitle')}</p>
      </div>

      {/* Quick actions */}
      <div className="no-print grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Link href="/buildings/new" className="btn-secondary">
          🏢 {t('dashboard.quick.addBuilding')}
        </Link>
        <Link href="/units/new" className="btn-secondary">
          🚪 {t('dashboard.quick.addUnit')}
        </Link>
        <Link href="/tenants/new" className="btn-secondary">
          👤 {t('dashboard.quick.addTenant')}
        </Link>
        <Link href="/payments/new" className="btn-secondary">
          💰 {t('dashboard.quick.recordPayment')}
        </Link>
      </div>

      {buildingCount === 0 ? (
        <EmptyState
          title={t('dashboard.emptyTitle')}
          body={t('dashboard.emptyBody')}
          action={
            <Link href="/buildings/new" className="btn-primary">
              {t('buildings.addFirst')}
            </Link>
          }
        />
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard
              label={t('dashboard.kpi.collected')}
              value={formatOMR(data.collectedThisMonthBaisa, locale)}
              tone="green"
            />
            <KpiCard
              label={t('dashboard.kpi.arrears')}
              value={formatOMR(data.totalArrearsBaisa, locale)}
              tone={data.totalArrearsBaisa > 0 ? 'red' : 'default'}
            />
            <KpiCard
              label={t('dashboard.kpi.occupancy')}
              value={t('dashboard.kpi.occupancyValue', {
                occupied: data.occupied,
                total: data.totalUnits
              })}
            />
            <KpiCard
              label={t('dashboard.kpi.expiring')}
              value={data.expiringCount}
              tone={data.expiringCount > 0 ? 'amber' : 'default'}
            />
          </div>

          {/* Attention list */}
          <section>
            <h2 className="mb-2 text-lg font-bold text-navy-900">{t('dashboard.attention.title')}</h2>
            {data.attention.length === 0 ? (
              <div className="banner-green">{t('dashboard.attention.allGood')}</div>
            ) : (
              <ul className="space-y-2">
                {data.attention.map((item, i) => (
                  <AttentionRow key={`${item.kind}-${item.leaseId}-${i}`} item={item} locale={locale} />
                ))}
              </ul>
            )}
          </section>

          {/* Recent payments */}
          <section>
            <h2 className="mb-2 text-lg font-bold text-navy-900">{t('dashboard.recent.title')}</h2>
            {data.recent.length === 0 ? (
              <p className="card text-sm text-slate-500">{t('dashboard.recent.empty')}</p>
            ) : (
              <div className="table-wrap">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>{t('payments.fields.tenant')}</th>
                      <th>{t('payments.fields.unit')}</th>
                      <th>{t('payments.fields.amount')}</th>
                      <th>{t('payments.fields.paidAt')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((p) => (
                      <tr key={p.id}>
                        <td className="font-medium">{p.lease.tenant.fullName}</td>
                        <td>
                          {p.lease.unit.building.name} — {p.lease.unit.unitNumber}
                        </td>
                        <td className="font-semibold tabular-nums text-green-700">
                          {formatOMR(p.amountBaisa, locale)}
                        </td>
                        <td>{formatDate(p.paidAt, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

async function AttentionRow({ item, locale }: { item: AttentionItem; locale: string }) {
  const t = await getTranslations();
  const tone = item.kind === 'LATE' ? 'red' : 'amber';
  const label =
    item.kind === 'LATE'
      ? t('dashboard.attention.late', { days: item.daysLate })
      : item.kind === 'DUE_SOON'
        ? t('dashboard.attention.dueSoon', {
            date: item.date ? formatDate(item.date, locale) : ''
          })
        : item.kind === 'PENDING_CHEQUE'
          ? t('dashboard.attention.chequeDue', {
              date: item.date ? formatDate(item.date, locale) : ''
            })
          : t('dashboard.attention.leaseExpiring', {
              date: item.date ? formatDate(item.date, locale) : ''
            });

  return (
    <li className="card flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={tone}>{label}</Chip>
          {item.amountBaisa > 0 ? (
            <span className={`text-sm font-bold tabular-nums ${tone === 'red' ? 'text-red-700' : 'text-amber-700'}`}>
              {formatOMR(item.amountBaisa, locale)}
            </span>
          ) : null}
        </div>
        <p className="mt-1 truncate text-sm font-medium text-navy-900">
          <Link href={`/units/${item.unitId}`} className="hover:underline">
            {item.buildingName} — {t('units.unitLabel', { number: item.unitNumber })}
          </Link>
        </p>
        <p className="text-xs text-slate-500">
          {item.tenantName} · {formatMonthYear(item.periodYear, item.periodMonth, locale)}
        </p>
      </div>
      {item.kind === 'LATE' || item.kind === 'DUE_SOON' ? (
        <WhatsAppReminder
          phone={item.tenantPhone}
          tenantName={item.tenantName}
          amountBaisa={item.amountBaisa || item.monthlyRentBaisa}
          periodYear={item.periodYear}
          periodMonth={item.periodMonth}
          compact
        />
      ) : null}
    </li>
  );
}
