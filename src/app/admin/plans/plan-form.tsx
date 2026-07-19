'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState, type ActionState } from '@/lib/action-state';

interface PlanValues {
  id?: string;
  code?: string;
  nameAr?: string;
  nameEn?: string;
  monthlyPriceOMR?: string;
  maxBuildings?: number | null;
  maxUnits?: number | null;
  active?: boolean;
}

export function PlanForm({
  action,
  values = {}
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  values?: PlanValues;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(action, idleState);
  return (
    <form action={formAction} className="card max-w-xl space-y-4" noValidate>
      <FormMessage state={state} />
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('admin.plans.fields.code')} htmlFor="code" error={state.fieldErrors?.code}>
          <input id="code" name="code" className="input" required defaultValue={values.code ?? ''} dir="ltr" />
        </Field>
        <Field
          label={t('admin.plans.fields.price')}
          htmlFor="monthlyPrice"
          error={state.fieldErrors?.monthlyPrice}
          hint={t('common.omrHint')}
        >
          <input
            id="monthlyPrice"
            name="monthlyPrice"
            inputMode="decimal"
            className="input"
            required
            defaultValue={values.monthlyPriceOMR ?? ''}
            dir="ltr"
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('admin.plans.fields.nameAr')} htmlFor="nameAr" error={state.fieldErrors?.nameAr}>
          <input id="nameAr" name="nameAr" className="input" required defaultValue={values.nameAr ?? ''} dir="rtl" />
        </Field>
        <Field label={t('admin.plans.fields.nameEn')} htmlFor="nameEn" error={state.fieldErrors?.nameEn}>
          <input id="nameEn" name="nameEn" className="input" required defaultValue={values.nameEn ?? ''} dir="ltr" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('admin.plans.fields.maxBuildings')}
          htmlFor="maxBuildings"
          error={state.fieldErrors?.maxBuildings}
          hint={t('admin.plans.emptyUnlimited')}
        >
          <input
            id="maxBuildings"
            name="maxBuildings"
            type="number"
            min={1}
            className="input"
            defaultValue={values.maxBuildings ?? ''}
          />
        </Field>
        <Field
          label={t('admin.plans.fields.maxUnits')}
          htmlFor="maxUnits"
          error={state.fieldErrors?.maxUnits}
          hint={t('admin.plans.emptyUnlimited')}
        >
          <input
            id="maxUnits"
            name="maxUnits"
            type="number"
            min={1}
            className="input"
            defaultValue={values.maxUnits ?? ''}
          />
        </Field>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
        <input
          type="checkbox"
          name="active"
          value="true"
          defaultChecked={values.active ?? true}
          className="h-5 w-5 accent-navy-800"
        />
        <span className="text-sm font-medium text-navy-900">{t('admin.plans.active')}</span>
      </label>
      <SubmitButton>{t('common.save')}</SubmitButton>
    </form>
  );
}
