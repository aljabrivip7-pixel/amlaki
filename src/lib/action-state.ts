// Shared result type for server actions used with useFormState.
// `message` and fieldError values are translation keys (see messages/*.json).

export interface ActionState {
  status: 'idle' | 'error' | 'success';
  /** Translation key for a form-level error/success message. */
  message?: string;
  /** Values interpolated into the message (e.g. plan limits). */
  messageValues?: Record<string, string | number>;
  /** Translation keys per field. */
  fieldErrors?: Record<string, string>;
  /** Extra payload (e.g. temp password shown once). */
  data?: Record<string, string>;
}

export const idleState: ActionState = { status: 'idle' };
