'use client';

// Shared client-side form primitives used with useFormState server actions.
// All visible text comes through next-intl (keys carried in ActionState).

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import type { ActionState } from '@/lib/action-state';

export function SubmitButton({
  children,
  className = 'btn-primary w-full sm:w-auto'
}: {
  children: ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}

/** Form-level message from an ActionState (error or success). */
export function FormMessage({ state }: { state: ActionState }) {
  const t = useTranslations();
  if (state.status === 'idle' || !state.message) return null;
  const cls = state.status === 'error' ? 'banner-red' : 'banner-green';
  return (
    <div className={`${cls} mb-4`} role={state.status === 'error' ? 'alert' : 'status'}>
      {t(state.message, state.messageValues)}
    </div>
  );
}

/** Label + control + field error. Pass the input as children. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  children
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  const t = useTranslations();
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className="form-hint">{hint}</p> : null}
      {error ? <p className="field-error">{t(error)}</p> : null}
    </div>
  );
}
