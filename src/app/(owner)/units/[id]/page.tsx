import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ActionButton } from '@/components/action-button';
import { Chip, PageHeader } from '@/components/ui';
import { WhatsAppReminder } from '@/components/whatsapp-button';
import { currentPeriod, formatDate, formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { getLeasePeriodStatus } from '@/lib/payment-status';
import { endLeaseAction } from '@/server/actions/lease-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { getUnitDetail } from '@/server/services/unit-service';

export default async function UnitDetailPage({ params }: { params: { id: string } }) {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const { unit, activeLease } = await getUnitDetail(ctx, params.id);
  const period = currentPeriod(new Date());
  const status = activeLease
    ? getLeasePeriodStatus(activeLease, activeLease.payments, period, new Date())
    : null;

  const allPayments = unit.leases
    .flatMap((l) => l.payments.map((p) => ({ ...p, tenantName: l.tenant.fullName })))
    .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime());

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${unit.building.name} — ${t('units.unitLabel', { number: unit.unitNumber })}`}
        action={
          <div className="no-print flex flex-wrap gap-2">
            {activeLease ? (
              <Link href={`/payments/new?leaseId=${activeLease.id}`} className="btn-primary">
                + {t('payments.record')}
              </Link>
            ) : (
              <Link href={`/leases/new?unitId=${unit.id}`} className="btn-primary">
                + {t('leases.add')}
              </Link>
            )}
            <Link href={`/units/${unit.id}/edit`} className="btn-secondary">
              {t('common.edit')}
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Unit info */}
        <section className="card">
          <h2 className="mb-3 font-bold text-navy-900">{t('units.infoTitle')}</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500">{t('units.fields.type')}</dt>
            <dd className="font-medium">{t(`units.types.${unit.type}`)}</dd>
            <dt className="text-slate-500">{t('units.fields.floor')}</dt>
            <dd className="font-medium">{unit.floor ?? '—'}</dd>
            <dt className="text-slate-500">{t('units.fields.monthlyRent')}</dt>
            <dd className="font-medium tabular-nums">{formatOMR(unit.monthlyRentBaisa, locale)}</dd>
            <dt className="text-slate-500">{t('units.fields.status')}</dt>
            <dd>
              {unit.status === 'OCCUPIED' ? (
                <Chip tone="navy">{t('status.occupied')}</Chip>
              ) : (
                <Chip tone="gray">{t('status.vacant')}</Chip>
              )}
            </dd>
            <dt className="text-slate-500">{t('units.fields.electricityAccountNo')}</dt>
            <dd className="font-medium" dir="ltr">
              {unit.electricityAccountNo ?? '—'}
            </dd>
            <dt className="text-slate-500">{t('units.fields.waterAccountNo')}</dt>
            <dd className="font-medium" dir="ltr">
              {unit.waterAccountNo ?? '—'}
            </dd>
          </dl>
          {unit.notes ? <p className="mt-3 text-sm text-slate-600">{unit.notes}</p> : null}
        </section>

        {/* Current lease */}
        <section className="card">
          <h2 className="mb-3 font-bold text-navy-900">{t('leases.currentTitle')}</h2>
          {!activeLease ? (
            <div className="py-4 text-center">
              <p className="text-sm text-slate-500">{t('leases.noneActive')}</p>
              <Link href={`/leases/new?unitId=${unit.id}`} className="btn-primary no-print mt-3">
                + {t('leases.add')}
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/tenants/${activeLease.tenantId}`}
                  className="font-semibold text-navy-900 hover:underline"
                >
                  {activeLease.tenant.fullName}
                </Link>
                {status ? (
                  <Chip
                    tone={
                      status.state === 'PAID'
                        ? 'green'
                        : status.state === 'LATE'
                          ? 'red'
                          : status.state === 'UPCOMING'
                            ? 'green'
                            : 'amber'
                    }
                  >
                    {status.state === 'PAID'
                      ? t('status.paid')
                      : status.state === 'LATE'
                        ? t('status.lateDays', { days: status.daysLate })
                        : status.state === 'PENDING_CHEQUE'
                          ? t('status.pendingCheque')
                          : status.state === 'DUE_SOON'
                            ? t('status.dueSoon')
                            : t('status.notDueYet')}
                  </Chip>
                ) : null}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-slate-500">{t('leases.fields.period')}</dt>
                <dd className="font-medium">
                  {formatDate(activeLease.startDate, locale)} → {formatDate(activeLease.endDate, locale)}
                </dd>
                <dt className="text-slate-500">{t('leases.fields.monthlyRent')}</dt>
                <dd className="font-medium tabular-nums">
                  {formatOMR(activeLease.monthlyRentBaisa, locale)}
                </dd>
                <dt className="text-slate-500">{t('leases.fields.rentDueDay')}</dt>
                <dd className="font-medium">{t('leases.dueDayValue', { day: activeLease.rentDueDay })}</dd>
                <dt className="text-slate-500">{t('leases.fields.securityDeposit')}</dt>
                <dd className="font-medium tabular-nums">
                  {formatOMR(activeLease.securityDepositBaisa, locale)}
                </dd>
                <dt className="text-slate-500">{t('leases.muni.title')}</dt>
                <dd className="font-medium">
                  {activeLease.muniRegistered
                    ? t('leases.muni.registeredValue', {
                        no: activeLease.muniRegistrationNo ?? '—'
                      })
                    : t('leases.muni.notRegistered')}
                </dd>
                {activeLease.contractPath ? (
                  <>
                    <dt className="text-slate-500">{t('leases.fields.contract')}</dt>
                    <dd>
                      <a
                        href={`/api/files/${activeLease.contractPath}`}
                        target="_blank"
                        className="font-medium text-navy-700 hover:underline"
                      >
                        {activeLease.contractName ?? t('common.download')}
                      </a>
                    </dd>
                  </>
                ) : null}
              </dl>
              <div className="no-print mt-4 flex flex-wrap items-center gap-2">
                {status && (status.state === 'LATE' || status.state === 'DUE_SOON') ? (
                  <WhatsAppReminder
                    phone={activeLease.tenant.phone}
                    tenantName={activeLease.tenant.fullName}
                    amountBaisa={status.remainingBaisa}
                    periodYear={period.year}
                    periodMonth={period.month}
                    compact
                  />
                ) : null}
                <ActionButton
                  action={endLeaseAction}
                  fields={{ id: activeLease.id, unitId: unit.id, mode: 'ENDED' }}
                  label={t('leases.end')}
                  confirmText={t('leases.endConfirm')}
                  className="btn-danger !min-h-9 !px-3 !py-1.5 !text-xs"
                />
              </div>
            </>
          )}
        </section>
      </div>

      {/* Payment history */}
      <section>
        <h2 className="mb-2 text-lg font-bold text-navy-900">{t('payments.historyTitle')}</h2>
        {allPayments.length === 0 ? (
          <p className="card text-sm text-slate-500">{t('payments.emptyForUnit')}</p>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{t('payments.fields.period')}</th>
                  <th>{t('payments.fields.tenant')}</th>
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
                    <td>{p.tenantName}</td>
                    <td className="font-semibold tabular-nums">{formatOMR(p.amountBaisa, locale)}</td>
                    <td>{t(`payments.methods.${p.method}`)}</td>
                    <td>
                      <Chip
                        tone={p.status === 'PAID' ? 'green' : p.status === 'BOUNCED' ? 'red' : 'amber'}
                      >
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
