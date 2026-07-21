import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  IconAlertCircle,
  IconBanknote,
  IconBuilding,
  IconCalendar,
  IconGrid,
  IconKey,
  IconReceipt,
  IconUserPlus,
  IconWrench
} from '@/components/icons';
import { Chip, EmptyState, KpiCard } from '@/components/ui';
import { WhatsAppReminder } from '@/components/whatsapp-button';
import { formatDate, formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { requireOwnerContext } from '@/server/auth/guards';
import { getOwnerDashboard, type AttentionItem } from '@/server/services/dashboard-service';
import { getMaintenanceCounts } from '@/server/services/maintenance-service';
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
  const maint = await getMaintenanceCounts(ctx);

  const todayStr = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-OM-u-nu-latn-ca-gregory' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
  ).format(new Date());

  const firstName = ctx.user.name.trim().split(/\s+/)[0] ?? ctx.user.name;

  return (
    <div className="space-y-6">
      {/* Welcome banner — compact, image with dark overlay for readability */}
      <section className="relative overflow-hidden rounded-card border border-line shadow-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/villa-banner.webp"
          alt=""
          width={1600}
          height={420}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950/85 via-ink-950/55 to-ink-950/25 rtl:bg-gradient-to-l" />
        <div className="relative flex min-h-36 flex-col justify-center gap-3 p-5 sm:min-h-40 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <p className="text-xs font-medium text-white/70">{todayStr}</p>
            <h1 className="mt-1 text-xl font-bold leading-snug text-white sm:text-2xl">
              {searchParams.welcome
                ? t('dashboard.welcomeTitle', { name: firstName })
                : t('dashboard.greeting', { name: firstName })}
            </h1>
            <p className="mt-1 text-sm text-white/80">
              {searchParams.welcome ? t('dashboard.welcomeBody') : t('dashboard.subtitle')}
            </p>
          </div>
          <div className="no-print shrink-0">
            {buildingCount === 0 ? (
              <Link href="/buildings/new" className="btn-accent">
                <IconBuilding className="h-[18px] w-[18px]" />
                {t('buildings.addFirst')}
              </Link>
            ) : (
              <Link href="/payments/new" className="btn-accent">
                <IconReceipt className="h-[18px] w-[18px]" />
                {t('dashboard.quick.recordPayment')}
              </Link>
            )}
          </div>
        </div>
      </section>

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
              icon={<IconBanknote className="h-5 w-5" />}
            />
            <KpiCard
              label={t('dashboard.kpi.arrears')}
              value={formatOMR(data.totalArrearsBaisa, locale)}
              tone={data.totalArrearsBaisa > 0 ? 'red' : 'default'}
              icon={<IconAlertCircle className="h-5 w-5" />}
            />
            <KpiCard
              label={t('dashboard.kpi.occupancy')}
              value={t('dashboard.kpi.occupancyValue', {
                occupied: data.occupied,
                total: data.totalUnits
              })}
              icon={<IconKey className="h-5 w-5" />}
            />
            <KpiCard
              label={t('dashboard.kpi.expiring')}
              value={data.expiringCount}
              tone={data.expiringCount > 0 ? 'amber' : 'default'}
              icon={<IconCalendar className="h-5 w-5" />}
            />
          </div>

          {/* Quick actions */}
          <div className="no-print grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Link href="/buildings/new" className="btn-secondary">
              <IconBuilding className="h-[18px] w-[18px] text-bronze-500" />
              {t('dashboard.quick.addBuilding')}
            </Link>
            <Link href="/units/new" className="btn-secondary">
              <IconGrid className="h-[18px] w-[18px] text-bronze-500" />
              {t('dashboard.quick.addUnit')}
            </Link>
            <Link href="/tenants/new" className="btn-secondary">
              <IconUserPlus className="h-[18px] w-[18px] text-bronze-500" />
              {t('dashboard.quick.addTenant')}
            </Link>
            <Link href="/payments/new" className="btn-secondary">
              <IconReceipt className="h-[18px] w-[18px] text-bronze-500" />
              {t('dashboard.quick.recordPayment')}
            </Link>
          </div>

          {/* Maintenance snapshot */}
          <Link
            href="/maintenance"
            className="card no-print flex flex-wrap items-center justify-between gap-3 hover:border-sand"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-bronze-50 text-bronze-500">
                <IconWrench className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink-900">{t('nav.maintenance')}</p>
                <p className="text-xs text-muted">{t('maintenance.dashboard.quickLink')}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-center">
                <span className="block text-lg font-bold tabular-nums text-ink-900">{maint.open}</span>
                <span className="text-xs text-muted">{t('maintenance.dashboard.openCard')}</span>
              </span>
              {maint.needsReview > 0 ? (
                <Chip tone="red">
                  {t('maintenance.cards.needsReview')}: {maint.needsReview}
                </Chip>
              ) : null}
            </div>
          </Link>

          {/* Attention list */}
          <section>
            <h2 className="mb-3 text-lg font-semibold text-ink-900">
              {t('dashboard.attention.title')}
            </h2>
            {data.attention.length === 0 && maint.newCount === 0 && maint.needsReview === 0 ? (
              <div className="banner-green">{t('dashboard.attention.allGood')}</div>
            ) : (
              <ul className="space-y-2">
                {maint.needsReview > 0 ? (
                  <li>
                    <Link href="/maintenance?linking=needs_review" className="card block hover:border-sand">
                      <div className="flex items-center gap-2">
                        <Chip tone="red">{maint.needsReview}</Chip>
                        <span className="text-sm font-medium text-ink-900">
                          {t('maintenance.dashboard.reviewAttention')}
                        </span>
                      </div>
                    </Link>
                  </li>
                ) : null}
                {maint.newCount > 0 ? (
                  <li>
                    <Link href="/maintenance?status=new" className="card block hover:border-sand">
                      <div className="flex items-center gap-2">
                        <Chip tone="amber">{maint.newCount}</Chip>
                        <span className="text-sm font-medium text-ink-900">
                          {t('maintenance.dashboard.newAttention')}
                        </span>
                      </div>
                    </Link>
                  </li>
                ) : null}
                {data.attention.map((item, i) => (
                  <AttentionRow key={`${item.kind}-${item.leaseId}-${i}`} item={item} locale={locale} />
                ))}
              </ul>
            )}
          </section>

          {/* Recent payments */}
          <section>
            <h2 className="mb-3 text-lg font-semibold text-ink-900">{t('dashboard.recent.title')}</h2>
            {data.recent.length === 0 ? (
              <p className="card text-sm text-muted">{t('dashboard.recent.empty')}</p>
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
                        <td className="font-semibold tabular-nums text-success">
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
            <span
              className={`text-sm font-bold tabular-nums ${tone === 'red' ? 'text-danger' : 'text-warning'}`}
            >
              {formatOMR(item.amountBaisa, locale)}
            </span>
          ) : null}
        </div>
        <p className="mt-1.5 truncate text-sm font-medium text-ink-900">
          <Link href={`/units/${item.unitId}`} className="hover:underline">
            {item.buildingName} — {t('units.unitLabel', { number: item.unitNumber })}
          </Link>
        </p>
        <p className="text-xs text-muted">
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
