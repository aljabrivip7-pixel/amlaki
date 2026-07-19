'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { renewSubscriptionAction } from '@/server/actions/admin-actions';

export interface PlanOption {
  id: string;
  label: string;
}

/** Inline renew: pick plan + new end date (defaults to +1 month). */
export function RenewForm({
  ownerId,
  plans,
  defaultPlanId,
  defaultEndDate,
  backTo,
  compact = false
}: {
  ownerId: string;
  plans: PlanOption[];
  defaultPlanId: string;
  defaultEndDate: string;
  backTo: 'dashboard' | 'detail';
  compact?: boolean;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(renewSubscriptionAction, idleState);
  return (
    <div>
      {!compact ? <FormMessage state={state} /> : null}
      <form action={formAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="ownerId" value={ownerId} />
        <input type="hidden" name="backTo" value={backTo} />
        <select
          name="planId"
          className={`input ${compact ? '!min-h-9 !w-auto !py-1 !text-xs' : 'max-w-44'}`}
          defaultValue={defaultPlanId}
          aria-label={t('admin.renew.plan')}
        >
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <input
          type="date"
          name="endDate"
          className={`input ${compact ? '!min-h-9 !w-auto !py-1 !text-xs' : 'max-w-44'}`}
          defaultValue={defaultEndDate}
          required
          aria-label={t('admin.renew.endDate')}
        />
        <SubmitButton
          className={compact ? 'btn-success !min-h-9 !px-3 !py-1.5 !text-xs' : 'btn-success'}
        >
          {t('admin.renew.submit')}
        </SubmitButton>
      </form>
      {compact && state.status === 'error' && state.message ? (
        <p className="field-error mt-1">{t(state.message)}</p>
      ) : null}
    </div>
  );
}
