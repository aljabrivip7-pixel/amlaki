'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState, type ActionState } from '@/lib/action-state';
import { BUILDING_TYPES } from '@/lib/enums';

interface BuildingValues {
  id?: string;
  name?: string;
  wilayat?: string;
  address?: string | null;
  floors?: number | null;
  type?: string;
  notes?: string | null;
}

export function BuildingForm({
  action,
  values = {}
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  values?: BuildingValues;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(action, idleState);
  return (
    <form action={formAction} className="card max-w-xl space-y-4" noValidate>
      <FormMessage state={state} />
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <Field label={t('buildings.fields.name')} htmlFor="name" error={state.fieldErrors?.name}>
        <input id="name" name="name" className="input" required defaultValue={values.name ?? ''} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('buildings.fields.wilayat')}
          htmlFor="wilayat"
          error={state.fieldErrors?.wilayat}
        >
          <input
            id="wilayat"
            name="wilayat"
            className="input"
            required
            defaultValue={values.wilayat ?? ''}
          />
        </Field>
        <Field label={t('buildings.fields.type')} htmlFor="type" error={state.fieldErrors?.type}>
          <select id="type" name="type" className="input" defaultValue={values.type ?? 'RESIDENTIAL'}>
            {BUILDING_TYPES.map((bt) => (
              <option key={bt} value={bt}>
                {t(`buildings.types.${bt}`)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field
        label={t('buildings.fields.address')}
        htmlFor="address"
        error={state.fieldErrors?.address}
      >
        <input id="address" name="address" className="input" defaultValue={values.address ?? ''} />
      </Field>
      <Field label={t('buildings.fields.floors')} htmlFor="floors" error={state.fieldErrors?.floors}>
        <input
          id="floors"
          name="floors"
          type="number"
          min={1}
          max={200}
          className="input"
          defaultValue={values.floors ?? ''}
        />
      </Field>
      <Field label={t('common.notes')} htmlFor="notes" error={state.fieldErrors?.notes}>
        <textarea id="notes" name="notes" className="input" rows={3} defaultValue={values.notes ?? ''} />
      </Field>
      <SubmitButton>{t('common.save')}</SubmitButton>
    </form>
  );
}
