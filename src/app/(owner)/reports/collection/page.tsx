import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui';
import { formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { requireOwnerContext } from '@/server/auth/guards';
import Link from 'next/link';
import { getMonthlyReport } from '@/server/services/report-service';
import { PrintButton } from '../print-button';

export default async function CollectionReportPage({
  searchParams
}: {
  searchParams: { month?: string };
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;

  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  if (searchParams.month && /^\d{4}-\d{2}$/.test(searchParams.month)) {
    const [y, m] = searchParams.month.split('-');
    year = parseInt(y ?? '', 10);
    month = parseInt(m ?? '', 10);
  }
  const monthValue = `${year}-${String(month).padStart(2, '0')}`;
  const report = await getMonthlyReport(ctx, { year, month });

  return (
    <div>
      <PageHeader
        title={t('reports.title')}
        action={<PrintButton label={t('reports.print')} />}
      />
      <form className="no-print mb-4 flex flex-wrap gap-2" action="/reports/collection" method="get">
        <input type="month" name="month" className="input max-w-48" defaultValue={monthValue} />
        <button type="submit" className="btn-secondary">
          {t('common.show')}
        </button>
        <Link href="/reports" className="btn-ghost">
          {t('reports.backToHub')}
        </Link>
      </form>

      <div className="mb-3 hidden print:block">
        <h2 className="text-lg font-bold">{t('app.name')}</h2>
        <p className="text-sm text-ink-600">
          {t('reports.printHeader', {
            month: formatMonthYear(year, month, locale),
            owner: ctx.user.name
          })}
        </p>
      </div>

      <p className="mb-2 text-sm font-semibold text-ink-900">
        {formatMonthYear(year, month, locale)}
      </p>

      {report.rows.length === 0 ? (
        <p className="card text-sm text-muted">{t('reports.empty')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>{t('reports.columns.building')}</th>
                <th>{t('reports.columns.collected')}</th>
                <th>{t('reports.columns.outstanding')}</th>
                <th>{t('reports.columns.occupancy')}</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row) => (
                <tr key={row.buildingId}>
                  <td className="font-medium">{row.buildingName}</td>
                  <td className="font-semibold tabular-nums text-success">
                    {formatOMR(row.collectedBaisa, locale)}
                  </td>
                  <td
                    className={`font-semibold tabular-nums ${row.outstandingBaisa > 0 ? 'text-danger' : 'text-muted'}`}
                  >
                    {formatOMR(row.outstandingBaisa, locale)}
                  </td>
                  <td>
                    {t('dashboard.kpi.occupancyValue', {
                      occupied: row.occupied,
                      total: row.totalUnits
                    })}
                  </td>
                </tr>
              ))}
              <tr className="bg-ivory font-bold">
                <td>{t('reports.total')}</td>
                <td className="tabular-nums text-success">
                  {formatOMR(report.totals.collectedBaisa, locale)}
                </td>
                <td className={`tabular-nums ${report.totals.outstandingBaisa > 0 ? 'text-danger' : ''}`}>
                  {formatOMR(report.totals.outstandingBaisa, locale)}
                </td>
                <td>
                  {t('dashboard.kpi.occupancyValue', {
                    occupied: report.totals.occupied,
                    total: report.totals.totalUnits
                  })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
