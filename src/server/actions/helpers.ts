import { headers } from 'next/headers';
import type { z } from 'zod';
import type { ActionState } from '@/lib/action-state';
import { AppError } from '../errors';
import { flattenFieldErrors } from '../validation';

export function clientIp(): string {
  const h = headers();
  return (
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    h.get('x-real-ip') ??
    'local'
  );
}

/** FormData -> plain string record (files are read separately). */
export function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string') out[key] = value;
  }
  return out;
}

export type ParseResult<T> = { ok: true; data: T } | { ok: false; state: ActionState };

export function parseForm<Schema extends z.ZodTypeAny>(
  schema: Schema,
  formData: FormData
): ParseResult<z.output<Schema>> {
  const result = schema.safeParse(formToObject(formData));
  if (!result.success) {
    return {
      ok: false,
      state: { status: 'error', message: 'errors.checkFields', fieldErrors: flattenFieldErrors(result.error) }
    };
  }
  return { ok: true, data: result.data };
}

/** Map thrown errors to an ActionState (redirects must happen OUTSIDE try/catch). */
export function errorState(e: unknown): ActionState {
  if (e instanceof AppError) {
    return { status: 'error', message: e.key, messageValues: e.values };
  }
  console.error('Unhandled action error:', e);
  return { status: 'error', message: 'errors.generic' };
}

/** Only allow internal redirect targets. */
export function safeRedirect(target: string | undefined | null, fallback: string): string {
  if (target && target.startsWith('/') && !target.startsWith('//')) return target;
  return fallback;
}

export function fileFromForm(formData: FormData, field: string): File | null {
  const value = formData.get(field);
  if (value instanceof File && value.size > 0) return value;
  return null;
}
