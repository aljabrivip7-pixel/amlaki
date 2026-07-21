'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import type { MaintenanceStatus } from '@/lib/enums';
import { changeStatusAction, setCostAction } from '@/server/actions/maintenance-actions';

/** Manual status workflow: New → Scheduled → In Progress → Completed / Cancelled. */
export function StatusForm({ id, options }: { id: string; options: MaintenanceStatus[] }) {
  const t = useTranslations();
  const [state, action] = useFormState(changeStatusAction, idleState);
  if (options.length === 0) {
    return <p className="text-sm text-muted">{t('maintenance.actions.noChange')}</p>;
  }
  return (
    <form action={action} className="space-y-2">
      <FormMessage state={state} />
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex-1">
          <label className="label" htmlFor="to">
            {t('maintenance.actions.changeStatusTitle')}
          </label>
          <select id="to" name="to" className="input" defaultValue={options[0]}>
            {options.map((s) => (
              <option key={s} value={s}>
                {t(`maintenance.statuses.${s}`)}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton className="btn-primary">{t('maintenance.actions.changeStatus')}</SubmitButton>
      </div>
    </form>
  );
}

/** Cost + notes (contractor / what was done) — required to power the reports. */
export function CostForm({
  id,
  currentOMR,
  currentNotes
}: {
  id: string;
  currentOMR: string;
  currentNotes: string | null;
}) {
  const t = useTranslations();
  const [state, action] = useFormState(setCostAction, idleState);
  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <input type="hidden" name="id" value={id} />
      <Field
        label={t('maintenance.actions.setCost')}
        htmlFor="cost"
        error={state.fieldErrors?.cost}
        hint={t('common.omrHint')}
      >
        <input
          id="cost"
          name="cost"
          inputMode="decimal"
          className="input"
          required
          defaultValue={currentOMR}
          dir="ltr"
        />
      </Field>
      <Field label={t('maintenance.fields.costNotes')} htmlFor="costNotes" error={state.fieldErrors?.costNotes}>
        <input
          id="costNotes"
          name="costNotes"
          className="input"
          defaultValue={currentNotes ?? ''}
          placeholder={t('maintenance.actions.costNotesPlaceholder')}
        />
      </Field>
      <SubmitButton className="btn-secondary">{t('maintenance.actions.save')}</SubmitButton>
    </form>
  );
}
