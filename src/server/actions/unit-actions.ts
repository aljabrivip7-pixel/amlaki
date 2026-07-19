'use server';

import { redirect } from 'next/navigation';
import type { ActionState } from '@/lib/action-state';
import { requireWritableOwnerContext } from '../auth/guards';
import { createUnit, deleteUnit, findOwnedUnit, updateUnit } from '../services/unit-service';
import { unitSchema } from '../validation';
import { errorState, parseForm } from './helpers';

export async function createUnitAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(unitSchema, formData);
  if (!parsed.ok) return parsed.state;
  let buildingId: string;
  try {
    const ctx = await requireWritableOwnerContext();
    const unit = await createUnit(ctx, parsed.data);
    buildingId = unit.buildingId;
  } catch (e) {
    return errorState(e);
  }
  redirect(`/buildings/${buildingId}`);
}

export async function updateUnitAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  const parsed = parseForm(unitSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await updateUnit(ctx, id, parsed.data);
  } catch (e) {
    return errorState(e);
  }
  redirect(`/units/${id}`);
}

export async function deleteUnitAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  let buildingId: string;
  try {
    const ctx = await requireWritableOwnerContext();
    const unit = await findOwnedUnit(ctx, id);
    await deleteUnit(ctx, id);
    buildingId = unit.buildingId;
  } catch (e) {
    return errorState(e);
  }
  redirect(`/buildings/${buildingId}`);
}
