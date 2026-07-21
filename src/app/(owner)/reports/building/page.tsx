import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ReportHeader } from '@/components/report-header';
import { Chip, KpiCard, PageHeader } from '@/components/ui';
import { formatDate, formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { resolveRangeFromParams } from '@/lib/report-range';
import { requireOwnerContext } from '@/server/auth/guards';
import { listBuildings } from '@/server/services/building-service';
import {
  getBuildingPerformanceReport,
  getReportBuilding
} from '@/server/services/report-service';
import { PrintButton } from '../print-button';
import { ReportControls } from '../report-controls';

export default async function BuildingReportPage({
  searchParams
}: {
  searchParams: { building?: string; range?: string; from?: string; to?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const buildings = await listBuildings(ctx);

  const buildingId = buildings.some((b) => b.id === searchParams.building)
    ? searchParams.building!
    : undefined;
  const range = resolveRangeFromParams(searchParams);
  const periodLabel =
    range.kind === 'year'
      ? String(range.start.getFullYear())
      : range.kind === 'month'
        ? formatMonthYear(range.start.getFullYear(), range.start.getMonth() + 1, locale)
        : `${formatDate(range.start, locale)} – ${formatDate(range.end, locale)}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('reports.hub.building.title')}
        action={
          <Link href="/reports" className="btn-secondary no-print">
            {t('reports.backToHub')}
          </Link>
        }
      />

      <ReportControls
        target="/reports/building"
        buildings={buildings.map((b) => ({ id: b.id, name: b.name }))}
        current={searchParams}
      />

      {!buildingId ? (
        <p className="card text-sm text-muted">{t('reports.pickBuilding')}</p>
      ) : (
        <BuildingReportBody
          ctx={ctx}
          buildingId={buildingId}
          range={range}
          periodLabel={periodLabel}
          locale={locale}
        />
      )}
    </div>
  );
}

const PAYMENT_STATUS_TONE = { paid: 'green', partial: 'amber', none: 'red', na: 'gray' } as const;

async function BuildingReportBody({
  ctx,
  buildingId,
  range,
  periodLabel,
  locale
}: {
  ctx: Awaited<ReturnType<typeof requireOwnerContext>>;
  buildingId: string;
  range: ReturnType<typeof resolveRangeFromParams>;
  periodLabel: string;
  locale: string;
}) {
  const t = await getTranslations();
  const building = await getReportBuilding(ctx, buildingId);
  const r = await getBuildingPerformanceReport(ctx, buildingId, range);
  const multiMonth = r.rent.byMonth.length > 1;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <ReportHeader
          title={t('reports.hub.building.title')}
          buildingName={building.name}
          wilayat={building.wilayat}
          ownerName={ctx.user.name}
          periodLabel={periodLabel}
        />
        <PrintButton label={t('reports.print')} />
      </div>

      {/* Occupancy */}
      <section>
        <h2 className="mb-2 text-lg font-semibold text-ink-900">{t('reports.building.occupancy')}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard
            label={t('reports.building.occupancyRate')}
            value={`${r.occupancy.occupancyRate}%`}
            tone="green"
          />
          <KpiCard
            label={t('dashboard.kpi.occupancy')}
            value={t('dashboard.kpi.occupancyValue', {
              occupied: r.occupancy.occupied,
              total: r.occupancy.totalUnits
            })}
          />
          <KpiCard label={t('reports.building.vacant')} value={r.occupancy.vacant} />
          <KpiCard
            label={t('reports.building.vacancyDays')}
            value={r.occupancy.vacancyDaysLost}
            tone={r.occupancy.vacancyDaysLost > 0 ? 'amber' : 'default'}
          />
        </div>
      </section>

      {/* Leasing + financial summary */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-semibold text-ink-900">{t('reports.building.leasing')}</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted">{t('reports.building.newLeases')}</dt>
            <dd className="font-semibold tabular-nums text-ink-900">{r.leasing.newLeases}</dd>
            <dt className="text-muted">{t('reports.building.endedLeases')}</dt>
            <dd className="font-semibold tabular-nums text-ink-900">{r.leasing.endedLeases}</dd>
            <dt className="text-muted">{t('reports.building.expiring60')}</dt>
            <dd className="font-semibold tabular-nums text-ink-900">{r.leasing.expiringNext60}</dd>
          </dl>
        </section>
        <section className="card">
          <h2 className="mb-3 font-semibold text-ink-900">{t('reports.building.financial')}</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted">{t('reports.building.rentCollected')}</dt>
            <dd className="font-semibold tabular-nums text-success">{formatOMR(r.rent.collectedBaisa, locale)}</dd>
            <dt className="text-muted">{t('reports.building.arrears')}</dt>
            <dd className={`font-semibold tabular-nums ${r.rent.outstandingBaisa > 0 ? 'text-danger' : 'text-ink-900'}`}>
              {formatOMR(r.rent.outstandingBaisa, locale)}
            </dd>
            <dt className="text-muted">{t('reports.building.collectionRate')}</dt>
            <dd className="font-semibold tabular-nums text-ink-900">{r.rent.collectionRate}%</dd>
            <dt className="text-muted">{t('reports.building.maintenanceCost')}</dt>
            <dd className="font-semibold tabular-nums text-ink-900">{formatOMR(r.maintenanceCostBaisa, locale)}</dd>
          </dl>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <span className="text-sm font-semibold text-ink-900">{t('reports.building.net')}</span>
            <span className={`text-lg font-bold tabular-nums ${r.netBaisa >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatOMR(r.netBaisa, locale)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">{t('reports.building.netNote')}</p>
        </section>
      </div>

      {/* Rent by month (only when the range spans multiple months) */}
      {multiMonth ? (
        <section>
          <h2 className="mb-2 text-lg font-semibold text-ink-900">{t('reports.building.rentByMonth')}</h2>
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('reports.columns.building')}</th>
                  <th>{t('reports.building.billed')}</th>
                  <th>{t('reports.columns.collected')}</th>
                  <th>{t('reports.columns.outstanding')}</th>
                </tr>
              </thead>
              <tbody>
                {r.rent.byMonth.map((m) => (
                  <tr key={`${m.year}-${m.month}`}>
                    <td>{formatMonthYear(m.year, m.month, locale)}</td>
                    <td className="tabular-nums">{formatOMR(m.billedBaisa, locale)}</td>
                    <td className="tabular-nums text-success">{formatOMR(m.collectedBaisa, locale)}</td>
                    <td className={`tabular-nums ${m.outstandingBaisa > 0 ? 'text-danger' : ''}`}>
                      {formatOMR(m.outstandingBaisa, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Unit-by-unit */}
      <section>
        <h2 className="mb-2 text-lg font-semibold text-ink-900">{t('reports.building.unitSummary')}</h2>
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>{t('reports.building.cols.unit')}</th>
                <th>{t('reports.building.cols.tenant')}</th>
                <th>{t('reports.building.cols.status')}</th>
                <th>{t('reports.building.cols.rent')}</th>
                <th>{t('reports.building.cols.payment')}</th>
                <th>{t('reports.building.cols.maintenance')}</th>
              </tr>
            </thead>
            <tbody>
              {r.units.map((u) => (
                <tr key={u.unitNumber}>
                  <td className="font-medium">{t('units.unitLabel', { number: u.unitNumber })}</td>
                  <td>{u.tenantName ?? '—'}</td>
                  <td>
                    {u.leaseStatus === 'OCCUPIED' ? (
                      <Chip tone="navy">{t('status.occupied')}</Chip>
                    ) : (
                      <Chip tone="gray">{t('status.vacant')}</Chip>
                    )}
                  </td>
                  <td className="tabular-nums">{formatOMR(u.monthlyRentBaisa, locale)}</td>
                  <td>
                    {u.paymentStatus === 'na' ? (
                      <span className="text-muted">—</span>
                    ) : (
                      <Chip tone={PAYMENT_STATUS_TONE[u.paymentStatus]}>
                        {t(`reports.building.payment.${u.paymentStatus}`)}
                      </Chip>
                    )}
                  </td>
                  <td className="tabular-nums">
                    {u.maintenanceCount > 0
                      ? `${u.maintenanceCount} · ${formatOMR(u.maintenanceCostBaisa, locale)}`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
