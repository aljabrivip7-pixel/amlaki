'use client';

// Small form-in-a-button for destructive/simple actions (delete, end lease,
// cheque cleared/bounced). Shows a confirm dialog and inline errors.

import { useTranslations } from 'next-intl';
import { useFormState, useFormStatus } from 'react-dom';
import { idleState, type ActionState } from '@/lib/action-state';

function InnerButton({ label, className }: { label: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? (
        <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {label}
    </button>
  );
}

export function ActionButton({
  action,
  fields,
  label,
  confirmText,
  className = 'btn-secondary'
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  fields: Record<string, string>;
  label: string;
  confirmText?: string;
  className?: string;
}) {
  const t = useTranslations();
  const [state, formAction] = useFormState(action, idleState);
  return (
    <div>
      <form
        action={formAction}
        onSubmit={(e) => {
          if (confirmText && !window.confirm(confirmText)) e.preventDefault();
        }}
      >
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <InnerButton label={label} className={className} />
      </form>
      {state.status === 'error' && state.message ? (
        <p className="field-error mt-1">{t(state.message, state.messageValues)}</p>
      ) : null}
    </div>
  );
}
