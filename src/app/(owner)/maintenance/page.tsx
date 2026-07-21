import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { LinkingBadge, StatusBadge } from '@/components/maintenance-ui';
import { KpiCard, PageHeader } from '@/components/ui';
import {
  IconAlertCircle,
  IconCheckCircle,
  IconClock,
  IconLink,
  IconWrench
} from '@/components/icons';
import { formatDate } from '@/lib/dates';
import {
  MAINTENANCE_ISSUE_TYPES,
  MAINTENANCE_LINKING_STATUSES,
  MAINTENANCE_STATUSES,
  type MaintenanceLinkingStatus,
  type MaintenanceStatus
} from '@/lib/enums';
import { requireOwnerContext } from '@/server/auth/guards';
import { listBuildings } from '@/server/services/building-service';
import {
  getMaintenanceCounts,
  listMaintenance,
  type MaintenanceFilters
} from '@/server/services/maintenance-service';

type SortKey = NonNullable<MaintenanceFilters['sort']>;
const SORTS: SortKey[] = ['newest', 'oldest', 'visit', 'status', 'building'];

export default async function MaintenancePage({
  searchParams
}: {
  searchParams: Record<string, string | undefined>;
}) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;

  const buildings = await listBuildings(ctx);
  const counts = await getMaintenanceCounts(ctx);

  const status = MAINTENANCE_STATUSES.includes(searchParams.status as MaintenanceStatus)
    ? (searchParams.status as MaintenanceStatus)
    : undefined;
  const linkingStatus = MAINTENANCE_LINKING_STATUSES.includes(
    searchParams.linking as MaintenanceLinkingStatus
  )
    ? (searchParams.linking as MaintenanceLinkingStatus)
    : undefined;
  const issueType = MAINTENANCE_ISSUE_TYPES.includes(searchParams.issueType as never)
    ? searchParams.issueType
    : undefined;
  const buildingId = buildings.some((b) => b.id === searchParams.building)
    ? searchParams.building
    : undefined;
  const sort = (SORTS.includes(searchParams.sort as SortKey) ? searchParams.sort : 'newest') as SortKey;
  const parseDate = (s?: string) =>
    s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : undefined;

  const filters: MaintenanceFilters = {
    search: searchParams.q?.trim() || undefined,
    buildingId,
    status,
    linkingStatus,
    issueType,
    assignee: searchParams.assignee?.trim() || undefined,
    from: parseDate(searchParams.from),
    to: parseDate(searchParams.to),
    sort,
    page: parseInt(searchParams.page ?? '1', 10) || 1
  };

  const { rows, total, page, pages } = await listMaintenance(ctx, filters);

  // Preserve filters across pagination links
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) if (v && k !== 'page') qs.set(k, v);
  const pageHref = (p: number) => {
    const params = new URLSearchParams(qs);
    params.set('page', String(p));
    return `/maintenance?${params.toString()}`;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('maintenance.title')}
        description={t('maintenance.subtitle')}
        action={
          <Link href="/maintenance/settings" className="btn-secondary no-print">
            {t('maintenance.settings.title')}
          </Link>
        }
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard
          label={t('maintenance.cards.new')}
          value={counts.newCount}
          tone={counts.newCount > 0 ? 'bronze' : 'default'}
          icon={<IconWrench className="h-5 w-5" />}
        />
        <KpiCard
          label={t('maintenance.cards.inProgress')}
          value={counts.inProgress}
          icon={<IconClock className="h-5 w-5" />}
        />
        <KpiCard
          label={t('maintenance.cards.waiting')}
          value={counts.waiting}
          tone={counts.waiting > 0 ? 'amber' : 'default'}
          icon={<IconClock className="h-5 w-5" />}
        />
        <KpiCard
          label={t('maintenance.cards.completedThisMonth')}
          value={counts.completedThisMonth}
          tone="green"
          icon={<IconCheckCircle className="h-5 w-5" />}
        />
        <KpiCard
          label={t('maintenance.cards.needsReview')}
          value={counts.needsReview}
          tone={counts.needsReview > 0 ? 'red' : 'default'}
          icon={<IconAlertCircle className="h-5 w-5" />}
        />
      </div>

      {/* Filters */}
      <form className="no-print grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4" action="/maintenance" method="get">
        <input
          type="search"
          name="q"
          className="input lg:col-span-2"
          placeholder={t('maintenance.filters.search')}
          defaultValue={searchParams.q ?? ''}
        />
        <select name="building" className="input" defaultValue={buildingId ?? ''}>
          <option value="">{t('maintenance.filters.allBuildings')}</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select name="status" className="input" defaultValue={status ?? ''}>
          <option value="">{t('maintenance.filters.allStatuses')}</option>
          {MAINTENANCE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`maintenance.statuses.${s}`)}
            </option>
          ))}
        </select>
        <select name="linking" className="input" defaultValue={linkingStatus ?? ''}>
          <option value="">{t('maintenance.filters.allLinking')}</option>
          {MAINTENANCE_LINKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`maintenance.linking.${s}`)}
            </option>
          ))}
        </select>
        <select name="issueType" className="input" defaultValue={issueType ?? ''}>
          <option value="">{t('maintenance.filters.allIssueTypes')}</option>
          {MAINTENANCE_ISSUE_TYPES.map((s) => (
            <option key={s} value={s}>
              {t(`maintenance.issueTypes.${s}`)}
            </option>
          ))}
        </select>
        <select name="sort" className="input" defaultValue={sort} aria-label={t('maintenance.sort.label')}>
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {t(`maintenance.sort.${s}`)}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-secondary flex-1">
            {t('maintenance.filters.apply')}
          </button>
          <Link href="/maintenance" className="btn-ghost">
            {t('maintenance.filters.clear')}
          </Link>
        </div>
      </form>

      {rows.length === 0 ? (
        total === 0 && !filters.search && !status && !linkingStatus ? (
          <div className="card flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bronze-50 text-bronze-500">
              <IconWrench className="h-6 w-6" />
            </span>
            <h2 className="text-lg font-semibold text-ink-900">{t('maintenance.emptyTitle')}</h2>
            <p className="max-w-sm text-sm text-muted">{t('maintenance.emptyBody')}</p>
            <Link href="/maintenance/settings" className="btn-primary">
              {t('maintenance.settings.title')}
            </Link>
          </div>
        ) : (
          <p className="card text-sm text-muted">{t('maintenance.empty')}</p>
        )
      ) : (
        <>
          {/* Desktop table */}
          <div className="table-wrap hidden md:block">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('maintenance.columns.ticket')}</th>
                  <th>{t('maintenance.columns.reporter')}</th>
                  <th>{t('maintenance.columns.building')}</th>
                  <th>{t('maintenance.columns.issueType')}</th>
                  <th>{t('maintenance.columns.visitTime')}</th>
                  <th>{t('maintenance.columns.status')}</th>
                  <th>{t('maintenance.columns.linking')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link href={`/maintenance/${r.id}`} className="font-semibold text-bronze-600 hover:underline" dir="ltr">
                        {r.ticketNumber}
                      </Link>
                      <p className="text-xs text-muted">{formatDate(r.submittedAt, locale)}</p>
                    </td>
                    <td>
                      <span className="font-medium text-ink-900">{r.reporterName}</span>
                      <p className="text-xs text-muted" dir="ltr">
                        {r.reporterPhoneNormalized ?? r.reporterPhoneRaw}
                      </p>
                    </td>
                    <td>
                      {r.building ? (
                        <span>
                          {r.building.name}
                          {r.unit ? ` — ${r.unit.unitNumber}` : ''}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-muted">
                          <IconLink className="h-4 w-4" />
                          {r.submittedBuildingValue}
                        </span>
                      )}
                    </td>
                    <td>{t(`maintenance.issueTypes.${r.issueType}`)}</td>
                    <td className="text-ink-700">{r.preferredVisitTime}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>
                      <LinkingBadge linkingStatus={r.linkingStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-2 md:hidden">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/maintenance/${r.id}`} className="card block">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-bronze-600" dir="ltr">
                      {r.ticketNumber}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 font-medium text-ink-900">{r.reporterName}</p>
                  <p className="text-xs text-muted">
                    {r.building ? r.building.name : r.submittedBuildingValue}
                    {r.unit ? ` — ${r.unit.unitNumber}` : ''} · {t(`maintenance.issueTypes.${r.issueType}`)}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-muted">{formatDate(r.submittedAt, locale)}</span>
                    <LinkingBadge linkingStatus={r.linkingStatus} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Pagination */}
          <div className="no-print flex items-center justify-between gap-2 text-sm">
            <span className="text-muted">
              {t('maintenance.pagination.summary', { shown: rows.length, total })}
            </span>
            {pages > 1 ? (
              <div className="flex items-center gap-2">
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} className="btn-secondary !min-h-9 !py-1.5">
                    {t('maintenance.pagination.prev')}
                  </Link>
                ) : null}
                <span className="text-muted">{t('maintenance.pagination.page', { page, pages })}</span>
                {page < pages ? (
                  <Link href={pageHref(page + 1)} className="btn-secondary !min-h-9 !py-1.5">
                    {t('maintenance.pagination.next')}
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
