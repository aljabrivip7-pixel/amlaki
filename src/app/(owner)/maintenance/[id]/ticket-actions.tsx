'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import {
  MAINTENANCE_COST_RESPONSIBILITIES,
  type MaintenanceStatus
} from '@/lib/enums';
import {
  addNoteAction,
  assignAction,
  changeStatusAction,
  scheduleAppointmentAction,
  setCostAction,
  setCostResponsibilityAction
} from '@/server/actions/maintenance-actions';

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

export function AssignForm({ id, current }: { id: string; current: string | null }) {
  const t = useTranslations();
  const [state, action] = useFormState(assignAction, idleState);
  return (
    <form action={action} className="space-y-2">
      <FormMessage state={state} />
      <input type="hidden" name="id" value={id} />
      <Field
        label={t('maintenance.actions.assignTitle')}
        htmlFor="assigneeName"
        error={state.fieldErrors?.assigneeName}
      >
        <div className="flex gap-2">
          <input
            id="assigneeName"
            name="assigneeName"
            className="input"
            required
            defaultValue={current ?? ''}
            placeholder={t('maintenance.actions.assigneePlaceholder')}
          />
          <SubmitButton className="btn-secondary">{t('maintenance.actions.assign')}</SubmitButton>
        </div>
      </Field>
    </form>
  );
}

export function AppointmentForm({ id, current }: { id: string; current: string | null }) {
  const t = useTranslations();
  const [state, action] = useFormState(scheduleAppointmentAction, idleState);
  return (
    <form action={action} className="space-y-2">
      <FormMessage state={state} />
      <input type="hidden" name="id" value={id} />
      <Field
        label={t('maintenance.actions.scheduleAppointment')}
        htmlFor="appointmentAt"
        error={state.fieldErrors?.appointmentAt}
      >
        <div className="flex gap-2">
          <input
            id="appointmentAt"
            name="appointmentAt"
            type="datetime-local"
            className="input"
            required
            defaultValue={current ?? ''}
          />
          <SubmitButton className="btn-secondary">{t('maintenance.actions.save')}</SubmitButton>
        </div>
      </Field>
    </form>
  );
}

export function NoteForm({ id }: { id: string }) {
  const t = useTranslations();
  const [state, action] = useFormState(addNoteAction, idleState);
  return (
    <form action={action} className="space-y-2">
      <FormMessage state={state} />
      <input type="hidden" name="id" value={id} />
      <Field label={t('maintenance.actions.addNote')} htmlFor="note" error={state.fieldErrors?.note}>
        <textarea
          id="note"
          name="note"
          className="input"
          rows={2}
          required
          placeholder={t('maintenance.actions.notePlaceholder')}
        />
      </Field>
      <SubmitButton className="btn-secondary">{t('maintenance.actions.addNote')}</SubmitButton>
    </form>
  );
}

export function CostForm({
  id,
  currentOMR,
  currentResponsibility
}: {
  id: string;
  currentOMR: string;
  currentResponsibility: string | null;
}) {
  const t = useTranslations();
  const [costState, costAction] = useFormState(setCostAction, idleState);
  const [respState, respAction] = useFormState(setCostResponsibilityAction, idleState);
  return (
    <div className="space-y-3">
      <form action={costAction} className="space-y-2">
        <FormMessage state={costState} />
        <input type="hidden" name="id" value={id} />
        <Field
          label={t('maintenance.actions.setCost')}
          htmlFor="cost"
          error={costState.fieldErrors?.cost}
          hint={t('common.omrHint')}
        >
          <div className="flex gap-2">
            <input
              id="cost"
              name="cost"
              inputMode="decimal"
              className="input"
              required
              defaultValue={currentOMR}
              dir="ltr"
            />
            <SubmitButton className="btn-secondary">{t('maintenance.actions.save')}</SubmitButton>
          </div>
        </Field>
      </form>
      <form action={respAction} className="space-y-2">
        <FormMessage state={respState} />
        <input type="hidden" name="id" value={id} />
        <Field label={t('maintenance.actions.setCostResponsibility')} htmlFor="value">
          <div className="flex gap-2">
            <select id="value" name="value" className="input" defaultValue={currentResponsibility ?? 'pending_decision'}>
              {MAINTENANCE_COST_RESPONSIBILITIES.map((r) => (
                <option key={r} value={r}>
                  {t(`maintenance.costResponsibilities.${r}`)}
                </option>
              ))}
            </select>
            <SubmitButton className="btn-secondary">{t('maintenance.actions.save')}</SubmitButton>
          </div>
        </Field>
      </form>
    </div>
  );
}
