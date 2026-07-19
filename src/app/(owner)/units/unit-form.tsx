'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState, type ActionState } from '@/lib/action-state';
import { UNIT_TYPES } from '@/lib/enums';

interface UnitValues {
  id?: string;
  buildingId?: string;
  unitNumber?: string;
  floor?: string | null;
  type?: string;
  monthlyRentOMR?: string;
  electricityAccountNo?: string | null;
  waterAccountNo?: string | null;
  notes?: string | null;
}

export function UnitForm({
  action,
  buildings,
  values = {},
  lockBuilding = false
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  buildings: { id: string; name: string }[];
  values?: UnitValues;
  lockBuilding?: boolean;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(action, idleState);
  return (
    <form action={formAction} className="card max-w-xl space-y-4" noValidate>
      <FormMessage state={state} />
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <Field
        label={t('units.fields.building')}
        htmlFor="buildingId"
        error={state.fieldErrors?.buildingId}
      >
        {lockBuilding && values.buildingId ? (
          <>
            <input type="hidden" name="buildingId" value={values.buildingId} />
            <input
              className="input bg-slate-50"
              disabled
              value={buildings.find((b) => b.id === values.buildingId)?.name ?? ''}
            />
          </>
        ) : (
          <select
            id="buildingId"
            name="buildingId"
            className="input"
            required
            defaultValue={values.buildingId ?? ''}
          >
            <option value="" disabled>
              {t('common.choose')}
            </option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('units.fields.unitNumber')}
          htmlFor="unitNumber"
          error={state.fieldErrors?.unitNumber}
        >
          <input
            id="unitNumber"
            name="unitNumber"
            className="input"
            required
            defaultValue={values.unitNumber ?? ''}
          />
        </Field>
        <Field label={t('units.fields.floor')} htmlFor="floor" error={state.fieldErrors?.floor}>
          <input id="floor" name="floor" className="input" defaultValue={values.floor ?? ''} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('units.fields.type')} htmlFor="type" error={state.fieldErrors?.type}>
          <select id="type" name="type" className="input" defaultValue={values.type ?? 'BR1'}>
            {UNIT_TYPES.map((ut) => (
              <option key={ut} value={ut}>
                {t(`units.types.${ut}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={t('units.fields.monthlyRent')}
          htmlFor="monthlyRent"
          error={state.fieldErrors?.monthlyRent}
          hint={t('common.omrHint')}
        >
          <input
            id="monthlyRent"
            name="monthlyRent"
            inputMode="decimal"
            className="input"
            required
            placeholder="250.000"
            defaultValue={values.monthlyRentOMR ?? ''}
            dir="ltr"
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('units.fields.electricityAccountNo')}
          htmlFor="electricityAccountNo"
          error={state.fieldErrors?.electricityAccountNo}
        >
          <input
            id="electricityAccountNo"
            name="electricityAccountNo"
            className="input"
            defaultValue={values.electricityAccountNo ?? ''}
            dir="ltr"
          />
        </Field>
        <Field
          label={t('units.fields.waterAccountNo')}
          htmlFor="waterAccountNo"
          error={state.fieldErrors?.waterAccountNo}
        >
          <input
            id="waterAccountNo"
            name="waterAccountNo"
            className="input"
            defaultValue={values.waterAccountNo ?? ''}
            dir="ltr"
          />
        </Field>
      </div>
      <Field label={t('common.notes')} htmlFor="notes" error={state.fieldErrors?.notes}>
        <textarea id="notes" name="notes" className="input" rows={3} defaultValue={values.notes ?? ''} />
      </Field>
      <SubmitButton>{t('common.save')}</SubmitButton>
    </form>
  );
}
