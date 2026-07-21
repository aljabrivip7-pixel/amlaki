'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ActionState } from '@/lib/action-state';
import { MAINTENANCE_STATUSES } from '@/lib/enums';
import { parseOMRToBaisa } from '@/lib/money';
import { requireWritableOwnerContext } from '../auth/guards';
import { changeMaintenanceStatus, setMaintenanceCost } from '../services/maintenance-service';
import { errorState, parseForm } from './helpers';

const idField = z.string().trim().min(1).max(64);

const statusSchema = z.object({
  id: idField,
  to: z.enum(MAINTENANCE_STATUSES)
});

const costSchema = z.object({
  id: idField,
  cost: z.string().trim().min(1, 'v.required').transform((s, ctx) => {
    const baisa = parseOMRToBaisa(s);
    if (baisa === null || baisa < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.money' });
      return z.NEVER;
    }
    return baisa;
  }),
  costNotes: z.string().trim().max(500).optional().transform((s) => (s ? s : null))
});

function detail(id: string) {
  return `/maintenance/${id}`;
}

export async function changeStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(statusSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await changeMaintenanceStatus(ctx, parsed.data.id, parsed.data.to);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(parsed.data.id)}?saved=1`);
}

export async function setCostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(costSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await setMaintenanceCost(ctx, parsed.data.id, parsed.data.cost, parsed.data.costNotes);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(parsed.data.id)}?saved=1`);
}
