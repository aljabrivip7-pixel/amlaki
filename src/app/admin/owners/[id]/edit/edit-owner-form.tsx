'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { adminUpdateOwnerAction } from '@/server/actions/admin-actions';

export function EditOwnerForm({
  ownerId,
  ownerUserId,
  values,
  email
}: {
  ownerId: string;
  ownerUserId: string;
  values: { name: string; phone: string };
  email: string;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(adminUpdateOwnerAction, idleState);
  return (
    <form action={formAction} className="card max-w-xl space-y-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="ownerUserId" value={ownerUserId} />
      <input type="hidden" name="ownerId" value={ownerId} />
      <Field label={t('auth.fields.email')} htmlFor="email-display">
        <input id="email-display" className="input bg-slate-50" disabled value={email} dir="ltr" />
      </Field>
      <Field label={t('auth.fields.fullName')} htmlFor="name" error={state.fieldErrors?.name}>
        <input id="name" name="name" className="input" required defaultValue={values.name} />
      </Field>
      <Field
        label={t('auth.fields.phone')}
        htmlFor="phone"
        error={state.fieldErrors?.phone}
        hint={t('auth.fields.phoneHint')}
      >
        <input id="phone" name="phone" type="tel" className="input" required defaultValue={values.phone} dir="ltr" />
      </Field>
      <SubmitButton>{t('common.save')}</SubmitButton>
    </form>
  );
}
