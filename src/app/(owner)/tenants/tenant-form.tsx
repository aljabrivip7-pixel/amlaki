'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState, type ActionState } from '@/lib/action-state';

interface TenantValues {
  id?: string;
  fullName?: string;
  phone?: string;
  nationality?: string | null;
  idNumber?: string | null;
  email?: string | null;
  notes?: string | null;
  idCopyName?: string | null;
}

export function TenantForm({
  action,
  values = {},
  showStartLease = false
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  values?: TenantValues;
  showStartLease?: boolean;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(action, idleState);
  return (
    <form action={formAction} className="card max-w-xl space-y-4" noValidate>
      <FormMessage state={state} />
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <Field label={t('tenants.fields.fullName')} htmlFor="fullName" error={state.fieldErrors?.fullName}>
        <input
          id="fullName"
          name="fullName"
          className="input"
          required
          defaultValue={values.fullName ?? ''}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('tenants.fields.phone')}
          htmlFor="phone"
          error={state.fieldErrors?.phone}
          hint={t('auth.fields.phoneHint')}
        >
          <input
            id="phone"
            name="phone"
            type="tel"
            className="input"
            required
            placeholder="+968 9XXX XXXX"
            defaultValue={values.phone ?? ''}
            dir="ltr"
          />
        </Field>
        <Field
          label={t('tenants.fields.nationality')}
          htmlFor="nationality"
          error={state.fieldErrors?.nationality}
        >
          <input
            id="nationality"
            name="nationality"
            className="input"
            defaultValue={values.nationality ?? ''}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('tenants.fields.idNumber')}
          htmlFor="idNumber"
          error={state.fieldErrors?.idNumber}
        >
          <input
            id="idNumber"
            name="idNumber"
            className="input"
            defaultValue={values.idNumber ?? ''}
            dir="ltr"
          />
        </Field>
        <Field label={t('tenants.fields.email')} htmlFor="email" error={state.fieldErrors?.email}>
          <input
            id="email"
            name="email"
            type="email"
            className="input"
            defaultValue={values.email ?? ''}
            dir="ltr"
          />
        </Field>
      </div>
      <Field
        label={t('tenants.fields.idCopy')}
        htmlFor="idCopy"
        error={state.fieldErrors?.idCopy}
        hint={values.idCopyName ? t('common.currentFile', { name: values.idCopyName }) : t('common.fileHint')}
      >
        <input
          id="idCopy"
          name="idCopy"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="input pt-2"
        />
      </Field>
      <Field label={t('common.notes')} htmlFor="notes" error={state.fieldErrors?.notes}>
        <textarea id="notes" name="notes" className="input" rows={3} defaultValue={values.notes ?? ''} />
      </Field>
      {showStartLease ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-sand-light bg-bronze-50 px-3 py-2">
          <input type="checkbox" name="startLease" value="1" defaultChecked className="h-5 w-5 accent-bronze-500" />
          <span className="text-sm font-medium text-ink-900">{t('tenants.startLeaseNow')}</span>
        </label>
      ) : null}
      <SubmitButton>{t('common.save')}</SubmitButton>
    </form>
  );
}
