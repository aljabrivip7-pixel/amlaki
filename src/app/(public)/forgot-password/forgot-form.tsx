'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { forgotPasswordAction } from '@/server/actions/auth-actions';

export function ForgotForm() {
  const t = useTranslations('auth');
  const [state, action] = useFormState(forgotPasswordAction, idleState);
  return (
    <form action={action} className="mt-5 space-y-4" noValidate>
      <FormMessage state={state} />
      {state.status !== 'success' ? (
        <>
          <Field label={t('fields.email')} htmlFor="email" error={state.fieldErrors?.email}>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              required
              autoComplete="email"
              dir="ltr"
            />
          </Field>
          <SubmitButton className="btn-primary w-full">{t('forgot.submit')}</SubmitButton>
        </>
      ) : null}
      <p className="text-center text-sm">
        <Link href="/login" className="font-medium text-bronze-600 hover:underline">
          {t('forgot.backToLogin')}
        </Link>
      </p>
    </form>
  );
}
