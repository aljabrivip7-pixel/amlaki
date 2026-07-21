'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { loginAction } from '@/server/actions/auth-actions';

export function LoginForm() {
  const t = useTranslations('auth');
  const [state, action] = useFormState(loginAction, idleState);
  return (
    <form action={action} className="mt-5 space-y-4" noValidate>
      <FormMessage state={state} />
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
      <Field label={t('fields.password')} htmlFor="password" error={state.fieldErrors?.password}>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          required
          autoComplete="current-password"
          dir="ltr"
        />
      </Field>
      <SubmitButton className="btn-primary w-full">{t('login.submit')}</SubmitButton>
      <div className="flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="font-medium text-bronze-600 hover:underline">
          {t('login.forgot')}
        </Link>
        <Link href="/signup" className="font-medium text-bronze-600 hover:underline">
          {t('login.noAccount')}
        </Link>
      </div>
    </form>
  );
}
