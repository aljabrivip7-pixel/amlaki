'use server';

import { redirect } from 'next/navigation';
import type { ActionState } from '@/lib/action-state';
import { requireWritableOwnerContext } from '../auth/guards';
import { createBuilding, deleteBuilding, updateBuilding } from '../services/building-service';
import { buildingSchema } from '../validation';
import { errorState, parseForm } from './helpers';

export async function createBuildingAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(buildingSchema, formData);
  if (!parsed.ok) return parsed.state;
  let id: string;
  try {
    const ctx = await requireWritableOwnerContext();
    const building = await createBuilding(ctx, parsed.data);
    id = building.id;
  } catch (e) {
    return errorState(e);
  }
  redirect(`/buildings/${id}`);
}

export async function updateBuildingAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  const parsed = parseForm(buildingSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await updateBuilding(ctx, id, parsed.data);
  } catch (e) {
    return errorState(e);
  }
  redirect(`/buildings/${id}`);
}

export async function deleteBuildingAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  try {
    const ctx = await requireWritableOwnerContext();
    await deleteBuilding(ctx, id);
  } catch (e) {
    return errorState(e);
  }
  redirect('/buildings');
}
