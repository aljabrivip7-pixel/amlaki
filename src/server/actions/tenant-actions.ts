'use server';

import { redirect } from 'next/navigation';
import type { ActionState } from '@/lib/action-state';
import { requireWritableOwnerContext } from '../auth/guards';
import { createTenant, updateTenant } from '../services/tenant-service';
import { tenantSchema } from '../validation';
import { errorState, fileFromForm, parseForm } from './helpers';

export async function createTenantAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = parseForm(tenantSchema, formData);
  if (!parsed.ok) return parsed.state;
  const startLease = formData.get('startLease') === '1';
  let tenantId: string;
  try {
    const ctx = await requireWritableOwnerContext();
    const tenant = await createTenant(ctx, parsed.data, fileFromForm(formData, 'idCopy'));
    tenantId = tenant.id;
  } catch (e) {
    return errorState(e);
  }
  // Wizard: create tenant -> straight into a lease on a vacant unit
  redirect(startLease ? `/leases/new?tenantId=${tenantId}` : `/tenants/${tenantId}`);
}

export async function updateTenantAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  const parsed = parseForm(tenantSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await updateTenant(ctx, id, parsed.data, fileFromForm(formData, 'idCopy'));
  } catch (e) {
    return errorState(e);
  }
  redirect(`/tenants/${id}`);
}
