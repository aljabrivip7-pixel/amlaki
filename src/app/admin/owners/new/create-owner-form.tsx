'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { Field, FormMessage, SubmitButton } from '@/components/form';
import { idleState } from '@/lib/action-state';
import { adminCreateOwnerAction } from '@/server/actions/admin-actions';

export function CreateOwnerForm({
  plans,
  defaultEndDate
}: {
  plans: { id: string; label: string }[];
  defaultEndDate: string;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(adminCreateOwnerAction, idleState);
  const [copied, setCopied] = useState(false);

  // Success: show the temp password EXACTLY ONCE with a copy button
  if (state.status === 'success' && state.data?.tempPassword) {
    return (
      <div className="card max-w-xl">
        <div className="banner-green" role="status">
          {t('admin.owners.createdFor', { name: state.data.name ?? '', email: state.data.email ?? '' })}
        </div>
        <p className="mt-4 text-sm font-semibold text-navy-900">{t('admin.owners.tempPassword')}</p>
        <p className="mt-1 text-sm text-red-700">{t('admin.owners.tempPasswordWarning')}</p>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-lg tracking-wider" dir="ltr">
            {state.data.tempPassword}
          </code>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              void navigator.clipboard.writeText(state.data?.tempPassword ?? '');
              setCopied(true);
            }}
          >
            {copied ? t('common.copied') : t('common.copy')}
          </button>
        </div>
        <Link href="/admin/owners" className="btn-primary mt-5">
          {t('admin.owners.backToList')}
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="card max-w-xl space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label={t('auth.fields.fullName')} htmlFor="name" error={state.fieldErrors?.name}>
        <input id="name" name="name" className="input" required />
      </Field>
      <Field label={t('auth.fields.email')} htmlFor="email" error={state.fieldErrors?.email}>
        <input id="email" name="email" type="email" className="input" required dir="ltr" />
      </Field>
      <Field
        label={t('auth.fields.phone')}
        htmlFor="phone"
        error={state.fieldErrors?.phone}
        hint={t('auth.fields.phoneHint')}
      >
        <input id="phone" name="phone" type="tel" className="input" required placeholder="+968 9XXX XXXX" dir="ltr" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('admin.renew.plan')} htmlFor="planId" error={state.fieldErrors?.planId}>
          <select id="planId" name="planId" className="input" required defaultValue="">
            <option value="" disabled>
              {t('common.choose')}
            </option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('admin.renew.endDate')} htmlFor="endDate" error={state.fieldErrors?.endDate}>
          <input id="endDate" name="endDate" type="date" className="input" required defaultValue={defaultEndDate} />
        </Field>
      </div>
      <SubmitButton>{t('admin.owners.createSubmit')}</SubmitButton>
    </form>
  );
}
