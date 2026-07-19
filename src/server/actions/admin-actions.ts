'use server';

import { redirect } from 'next/navigation';
import type { ActionState } from '@/lib/action-state';
import { requireAdmin } from '../auth/guards';
import {
  adminCreateOwner,
  adminUpdateOwner,
  createPlan,
  renewSubscription,
  setOwnerStatus,
  updatePlan
} from '../services/admin-service';
import {
  adminCreateOwnerSchema,
  adminRenewSchema,
  adminUpdateOwnerSchema,
  planSchema
} from '../validation';
import { errorState, parseForm } from './helpers';

export async function adminCreateOwnerAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(adminCreateOwnerSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const admin = await requireAdmin();
    const { user, tempPassword } = await adminCreateOwner(admin, parsed.data);
    // Temp password shown exactly once, in the action result
    return {
      status: 'success',
      message: 'admin.owners.created',
      data: { tempPassword, email: user.email, name: user.name }
    };
  } catch (e) {
    return errorState(e);
  }
}

export async function adminUpdateOwnerAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(adminUpdateOwnerSchema, formData);
  if (!parsed.ok) return parsed.state;
  const ownerId = String(formData.get('ownerId') ?? '');
  try {
    const admin = await requireAdmin();
    await adminUpdateOwner(admin, parsed.data);
  } catch (e) {
    return errorState(e);
  }
  redirect(`/admin/owners/${ownerId}?saved=1`);
}

export async function setOwnerStatusAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const userId = String(formData.get('userId') ?? '');
  const ownerId = String(formData.get('ownerId') ?? '');
  const status = formData.get('status') === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE';
  try {
    const admin = await requireAdmin();
    await setOwnerStatus(admin, userId, status);
  } catch (e) {
    return errorState(e);
  }
  redirect(`/admin/owners/${ownerId}`);
}

export async function renewSubscriptionAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(adminRenewSchema, formData);
  if (!parsed.ok) return parsed.state;
  const backTo = formData.get('backTo') === 'dashboard' ? '/admin' : `/admin/owners/${parsed.data.ownerId}`;
  try {
    const admin = await requireAdmin();
    await renewSubscription(admin, parsed.data);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${backTo}?renewed=1`);
}

export async function createPlanAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(planSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const admin = await requireAdmin();
    await createPlan(admin, parsed.data);
  } catch (e) {
    return errorState(e);
  }
  redirect('/admin/plans');
}

export async function updatePlanAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  const parsed = parseForm(planSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const admin = await requireAdmin();
    await updatePlan(admin, id, parsed.data);
  } catch (e) {
    return errorState(e);
  }
  redirect('/admin/plans');
}
