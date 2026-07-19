'use server';

import { redirect } from 'next/navigation';
import type { ActionState } from '@/lib/action-state';
import { requireWritableOwnerContext } from '../auth/guards';
import { createLease, endLease } from '../services/lease-service';
import { leaseSchema } from '../validation';
import { errorState, fileFromForm, parseForm } from './helpers';

export async function createLeaseAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(leaseSchema, formData);
  if (!parsed.ok) return parsed.state;
  let unitId: string;
  try {
    const ctx = await requireWritableOwnerContext();
    const lease = await createLease(ctx, parsed.data, fileFromForm(formData, 'contract'));
    unitId = lease.unitId;
  } catch (e) {
    return errorState(e);
  }
  redirect(`/units/${unitId}?leased=1`);
}

export async function endLeaseAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  const mode = formData.get('mode') === 'TERMINATED' ? 'TERMINATED' : 'ENDED';
  let unitId = String(formData.get('unitId') ?? '');
  try {
    const ctx = await requireWritableOwnerContext();
    await endLease(ctx, id, mode);
  } catch (e) {
    return errorState(e);
  }
  redirect(unitId ? `/units/${unitId}` : '/buildings');
}
