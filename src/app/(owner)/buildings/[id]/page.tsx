import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ActionButton } from '@/components/action-button';
import { Chip, EmptyState, PageHeader } from '@/components/ui';
import { currentPeriod } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { getLeasePeriodStatus } from '@/lib/payment-status';
import { deleteBuildingAction } from '@/server/actions/building-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { getBuilding } from '@/server/services/building-service';

export default async function BuildingDetailPage({ params }: { params: { id: string } }) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const building = await getBuilding(ctx, params.id);
  const period = currentPeriod(new Date());
  const today = new Date();

  return (
    <div className="space-y-4">
      <PageHeader
        title={building.name}
        action={
          <div className="no-print flex gap-2">
            <Link href={`/units/new?buildingId=${building.id}`} className="btn-primary">
              + {t('units.add')}
            </Link>
            <Link href={`/buildings/${building.id}/edit`} className="btn-secondary">
              {t('common.edit')}
            </Link>
          </div>
        }
      />
      <p className="-mt-3 text-sm text-slate-500">
        {building.wilayat} · {t(`buildings.types.${building.type}`)}
        {building.address ? ` · ${building.address}` : ''}
        {building.floors ? ` · ${t('buildings.floorsCount', { count: building.floors })}` : ''}
      </p>

      {building.units.length === 0 ? (
        <EmptyState
          title={t('units.emptyTitle')}
          body={t('units.emptyBody')}
          action={
            <Link href={`/units/new?buildingId=${building.id}`} className="btn-primary">
              {t('units.addFirst')}
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {building.units.map((unit) => {
            const lease = unit.leases[0];
            let chip: { tone: 'green' | 'amber' | 'red' | 'gray'; label: string };
            if (!lease) {
              chip = { tone: 'gray', label: t('status.vacant') };
            } else {
              const s = getLeasePeriodStatus(lease, lease.payments, period, today);
              chip =
                s.state === 'PAID'
                  ? { tone: 'green', label: t('status.paid') }
                  : s.state === 'LATE'
                    ? { tone: 'red', label: t('status.lateDays', { days: s.daysLate }) }
                    : s.state === 'PENDING_CHEQUE'
                      ? { tone: 'amber', label: t('status.pendingCheque') }
                      : s.state === 'DUE_SOON'
                        ? { tone: 'amber', label: t('status.dueSoon') }
                        : { tone: 'green', label: t('status.notDueYet') };
            }
            return (
              <Link key={unit.id} href={`/units/${unit.id}`} className="card block hover:border-navy-300">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-navy-900">
                    {t('units.unitLabel', { number: unit.unitNumber })}
                  </span>
                  <Chip tone={chip.tone}>{chip.label}</Chip>
                </div>
                <p className="mt-1 text-xs text-slate-500">{t(`units.types.${unit.type}`)}</p>
                <p className="mt-2 text-sm font-semibold tabular-nums text-slate-700">
                  {formatOMR(unit.monthlyRentBaisa, locale)}
                  <span className="text-xs font-normal text-slate-400"> / {t('common.month')}</span>
                </p>
                {lease ? (
                  <p className="mt-1 truncate text-xs text-slate-500">{lease.tenant.fullName}</p>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}

      {building.units.length === 0 ? (
        <div className="no-print">
          <ActionButton
            action={deleteBuildingAction}
            fields={{ id: building.id }}
            label={t('buildings.delete')}
            confirmText={t('buildings.deleteConfirm')}
            className="btn-danger"
          />
        </div>
      ) : null}
    </div>
  );
}
