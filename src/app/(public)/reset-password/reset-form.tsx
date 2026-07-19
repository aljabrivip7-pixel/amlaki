'use client';

import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { PasswordWithStrength } from '@/components/password-strength';
import { idleState } from '@/lib/action-state';
import { resetPasswordAction } from '@/server/actions/auth-actions';

export function ResetForm({ token }: { token: string }) {
  const t = useTranslations('auth');
  const [state, action] = useFormState(resetPasswordAction, idleState);
  return (
    <form action={action} className="mt-5 space-y-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <Field
        label={t('fields.newPassword')}
        htmlFor="password"
        error={state.fieldErrors?.password}
      >
        <PasswordWithStrength name="password" id="password" />
      </Field>
      <Field
        label={t('fields.confirmPassword')}
        htmlFor="confirmPassword"
        error={state.fieldErrors?.confirmPassword}
      >
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          className="input"
          required
          autoComplete="new-password"
          dir="ltr"
        />
      </Field>
      <SubmitButton className="btn-primary w-full">{t('reset.submit')}</SubmitButton>
    </form>
  );
}
