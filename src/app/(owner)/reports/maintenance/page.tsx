import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { BarChart, type BarDatum } from '@/components/bar-chart';
import { ReportHeader } from '@/components/report-header';
import { KpiCard, PageHeader } from '@/components/ui';
import { formatDate, formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { resolveRangeFromParams } from '@/lib/report-range';
import { requireOwnerContext } from '@/server/auth/guards';
import { listBuildings } from '@/server/services/building-service';
import { getMaintenanceReport, getReportBuilding } from '@/server/services/report-service';
import { PrintButton } from '../print-button';
import { ReportControls } from '../report-controls';

export default async function MaintenanceReportPage({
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
        title={t('reports.hub.maintenance.title')}
        action={
          <Link href="/reports" className="btn-secondary no-print">
            {t('reports.backToHub')}
          </Link>
        }
      />

      <ReportControls
        target="/reports/maintenance"
        buildings={buildings.map((b) => ({ id: b.id, name: b.name }))}
        current={searchParams}
      />

      {!buildingId ? (
        <p className="card text-sm text-muted">{t('reports.pickBuilding')}</p>
      ) : (
        <MaintenanceReportBody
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

async function MaintenanceReportBody({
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
  const report = await getMaintenanceReport(ctx, buildingId, range);

  const chartData: BarDatum[] = report.costPerMonth.map((m) => ({
    label: formatMonthYear(m.year, m.month, locale).split(' ')[0] ?? '',
    value: m.totalCostBaisa,
    display: formatOMR(m.totalCostBaisa, locale)
  }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <ReportHeader
          title={t('reports.hub.maintenance.title')}
          buildingName={building.name}
          wilayat={building.wilayat}
          ownerName={ctx.user.name}
          periodLabel={periodLabel}
        />
        <PrintButton label={t('reports.print')} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={t('reports.maintenance.total')} value={report.total} />
        <KpiCard
          label={t('reports.maintenance.completed')}
          value={report.byStatus.completed ?? 0}
          tone="green"
        />
        <KpiCard
          label={t('reports.maintenance.totalCost')}
          value={formatOMR(report.totalCostBaisa, locale)}
          tone="bronze"
        />
        <KpiCard
          label={t('reports.maintenance.avgCost')}
          value={formatOMR(report.avgCostBaisa, locale)}
        />
      </div>

      {/* Status + issue-type breakdown */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-semibold text-ink-900">{t('reports.maintenance.byStatus')}</h2>
          <ul className="space-y-1.5 text-sm">
            {['completed', 'in_progress', 'scheduled', 'new', 'cancelled'].map((s) => (
              <li key={s} className="flex justify-between">
                <span className="text-muted">{t(`maintenance.statuses.${s}`)}</span>
                <span className="font-semibold tabular-nums text-ink-900">{report.byStatus[s] ?? 0}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2 className="mb-3 font-semibold text-ink-900">{t('reports.maintenance.byType')}</h2>
          <ul className="space-y-1.5 text-sm">
            {Object.keys(report.byIssueType).length === 0 ? (
              <li className="text-muted">{t('reports.maintenance.noData')}</li>
            ) : (
              Object.entries(report.byIssueType).map(([type, count]) => (
                <li key={type} className="flex justify-between">
                  <span className="text-muted">{t(`maintenance.issueTypes.${type}`)}</span>
                  <span className="font-semibold tabular-nums text-ink-900">{count}</span>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      {/* Cost per month chart */}
      <section className="card">
        <h2 className="mb-3 font-semibold text-ink-900">{t('reports.maintenance.costPerMonth')}</h2>
        <BarChart data={chartData} emptyLabel={t('reports.maintenance.noData')} />
      </section>

      {/* Cost breakdown by type */}
      <section>
        <h2 className="mb-2 text-lg font-semibold text-ink-900">{t('reports.maintenance.costByType')}</h2>
        {report.costByType.length === 0 ? (
          <p className="card text-sm text-muted">{t('reports.maintenance.noData')}</p>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('reports.maintenance.cols.type')}</th>
                  <th>{t('reports.maintenance.cols.count')}</th>
                  <th>{t('reports.maintenance.cols.totalCost')}</th>
                </tr>
              </thead>
              <tbody>
                {report.costByType.map((row) => (
                  <tr key={row.issueType}>
                    <td>{t(`maintenance.issueTypes.${row.issueType}`)}</td>
                    <td className="tabular-nums">{row.count}</td>
                    <td className="font-semibold tabular-nums">{formatOMR(row.totalCostBaisa, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Itemized */}
      <section>
        <h2 className="mb-2 text-lg font-semibold text-ink-900">{t('reports.maintenance.itemized')}</h2>
        {report.items.length === 0 ? (
          <p className="card text-sm text-muted">{t('reports.maintenance.noData')}</p>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('reports.maintenance.cols.ticket')}</th>
                  <th>{t('reports.maintenance.cols.unit')}</th>
                  <th>{t('reports.maintenance.cols.type')}</th>
                  <th>{t('reports.maintenance.cols.submitted')}</th>
                  <th>{t('reports.maintenance.cols.completed')}</th>
                  <th>{t('reports.maintenance.cols.cost')}</th>
                  <th>{t('reports.maintenance.cols.notes')}</th>
                </tr>
              </thead>
              <tbody>
                {report.items.map((it) => (
                  <tr key={it.ticketNumber}>
                    <td className="font-medium" dir="ltr">
                      {it.ticketNumber}
                    </td>
                    <td>{it.unitNumber ?? '—'}</td>
                    <td>{t(`maintenance.issueTypes.${it.issueType}`)}</td>
                    <td>{formatDate(it.submittedAt, locale)}</td>
                    <td>{it.completedAt ? formatDate(it.completedAt, locale) : '—'}</td>
                    <td className="tabular-nums">
                      {it.costBaisa !== null ? formatOMR(it.costBaisa, locale) : '—'}
                    </td>
                    <td className="text-xs text-muted">{it.costNotes ?? '—'}</td>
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
