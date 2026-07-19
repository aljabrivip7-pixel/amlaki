import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ActionButton } from '@/components/action-button';
import { Chip, PageHeader } from '@/components/ui';
import { formatDate, formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';
import { chequeStatusAction } from '@/server/actions/payment-actions';
import { requireOwnerContext } from '@/server/auth/guards';
import { listCheques } from '@/server/services/payment-service';

export default async function ChequesPage() {
  const ctx = await requireOwnerContext();
  const t = await getTranslations();
  const locale = ctx.user.locale;
  const cheques = await listCheques(ctx);
  const today = new Date();

  return (
    <div>
      <PageHeader
        title={t('payments.chequesTitle')}
        action={
          <Link href="/payments" className="btn-secondary no-print">
            {t('payments.backToPayments')}
          </Link>
        }
      />
      <p className="mb-4 text-sm text-slate-500">{t('payments.chequesSubtitle')}</p>
      {cheques.length === 0 ? (
        <p className="card text-sm text-slate-500">{t('payments.noCheques')}</p>
      ) : (
        <ul className="space-y-2">
          {cheques.map((c) => {
            const overdue =
              c.status === 'PENDING_CHEQUE' && c.chequeDate !== null && c.chequeDate <= today;
            return (
              <li key={c.id} className="card flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip
                      tone={c.status === 'PAID' ? 'green' : c.status === 'BOUNCED' ? 'red' : overdue ? 'red' : 'amber'}
                    >
                      {t(`payments.statuses.${c.status}`)}
                    </Chip>
                    <span className="text-sm font-bold tabular-nums text-navy-900">
                      {formatOMR(c.amountBaisa, locale)}
                    </span>
                    {c.chequeDate ? (
                      <span className="text-sm text-slate-600">
                        {t('payments.chequeDateLabel', { date: formatDate(c.chequeDate, locale) })}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm font-medium text-navy-900">
                    {c.lease.tenant.fullName} · {c.lease.unit.building.name} —{' '}
                    {c.lease.unit.unitNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatMonthYear(c.periodYear, c.periodMonth, locale)}
                    {c.chequeBank ? ` · ${c.chequeBank}` : ''}
                    {c.chequeNumber ? ` · #${c.chequeNumber}` : ''}
                  </p>
                </div>
                {c.status === 'PENDING_CHEQUE' ? (
                  <div className="no-print flex gap-2">
                    <ActionButton
                      action={chequeStatusAction}
                      fields={{ id: c.id, outcome: 'PAID' }}
                      label={t('payments.markCleared')}
                      className="btn-success !min-h-9 !px-3 !py-1.5 !text-xs"
                    />
                    <ActionButton
                      action={chequeStatusAction}
                      fields={{ id: c.id, outcome: 'BOUNCED' }}
                      label={t('payments.markBounced')}
                      confirmText={t('payments.bounceConfirm')}
                      className="btn-danger !min-h-9 !px-3 !py-1.5 !text-xs"
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
