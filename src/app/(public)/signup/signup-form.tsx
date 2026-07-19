'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { PasswordWithStrength } from '@/components/password-strength';
import { idleState } from '@/lib/action-state';
import { signupAction } from '@/server/actions/auth-actions';

export function SignupForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const [state, action] = useFormState(signupAction, idleState);
  return (
    <form action={action} className="mt-5 space-y-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="locale" value={locale} />
      {/* Honeypot — hidden from humans, filled by bots */}
      <div className="hidden" aria-hidden>
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <Field label={t('fields.fullName')} htmlFor="name" error={state.fieldErrors?.name}>
        <input id="name" name="name" type="text" className="input" required autoComplete="name" />
      </Field>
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
      <Field
        label={t('fields.phone')}
        htmlFor="phone"
        error={state.fieldErrors?.phone}
        hint={t('fields.phoneHint')}
      >
        <input
          id="phone"
          name="phone"
          type="tel"
          className="input"
          required
          autoComplete="tel"
          placeholder="+968 9XXX XXXX"
          dir="ltr"
        />
      </Field>
      <Field label={t('fields.password')} htmlFor="password" error={state.fieldErrors?.password}>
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
      <SubmitButton className="btn-primary w-full">{t('signup.submit')}</SubmitButton>
      <p className="text-center text-sm text-slate-500">
        {t('signup.trialNote')}
      </p>
      <p className="text-center text-sm">
        <Link href="/login" className="font-medium text-navy-700 hover:underline">
          {t('signup.haveAccount')}
        </Link>
      </p>
    </form>
  );
}
