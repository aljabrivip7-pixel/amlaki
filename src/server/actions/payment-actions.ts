'use server';

import { redirect } from 'next/navigation';
import type { ActionState } from '@/lib/action-state';
import { requireWritableOwnerContext } from '../auth/guards';
import { deletePayment, recordPayment, setChequeStatus } from '../services/payment-service';
import { paymentSchema } from '../validation';
import { errorState, parseForm, safeRedirect } from './helpers';

export async function recordPaymentAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(paymentSchema, formData);
  if (!parsed.ok) return parsed.state;
  const target = safeRedirect(String(formData.get('redirectTo') ?? ''), '/payments');
  try {
    const ctx = await requireWritableOwnerContext();
    await recordPayment(ctx, parsed.data);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${target}${target.includes('?') ? '&' : '?'}saved=1`);
}

export async function chequeStatusAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  const outcome = formData.get('outcome') === 'BOUNCED' ? 'BOUNCED' : 'PAID';
  try {
    const ctx = await requireWritableOwnerContext();
    await setChequeStatus(ctx, id, outcome);
  } catch (e) {
    return errorState(e);
  }
  redirect('/payments/cheques');
}

export async function deletePaymentAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  const target = safeRedirect(String(formData.get('redirectTo') ?? ''), '/payments');
  try {
    const ctx = await requireWritableOwnerContext();
    await deletePayment(ctx, id);
  } catch (e) {
    return errorState(e);
  }
  redirect(target);
}
