'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ActionState } from '@/lib/action-state';
import {
  MAINTENANCE_COST_RESPONSIBILITIES,
  MAINTENANCE_STATUSES
} from '@/lib/enums';
import { parseOMRToBaisa } from '@/lib/money';
import { requireWritableOwnerContext } from '../auth/guards';
import {
  addMaintenanceNote,
  assignMaintenance,
  changeMaintenanceStatus,
  manualLinkMaintenance,
  scheduleMaintenanceAppointment,
  setMaintenanceCost,
  setMaintenanceCostResponsibility
} from '../services/maintenance-service';
import { errorState, parseForm } from './helpers';

const idField = z.string().trim().min(1).max(64);

const statusSchema = z.object({
  id: idField,
  to: z.enum(MAINTENANCE_STATUSES),
  resolutionNotes: z.string().trim().max(4000).optional().transform((s) => (s ? s : undefined))
});

const assignSchema = z.object({
  id: idField,
  assigneeName: z.string({ required_error: 'v.required' }).trim().min(1, 'v.required').max(120, 'v.tooLong')
});

const appointmentSchema = z.object({
  id: idField,
  appointmentAt: z.string().trim().min(1, 'v.required').transform((s, ctx) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'v.date' });
      return z.NEVER;
    }
    return d;
  })
});

const noteSchema = z.object({
  id: idField,
  note: z.string({ required_error: 'v.required' }).trim().min(1, 'v.required').max(2000, 'v.tooLong')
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
  })
});

const costResponsibilitySchema = z.object({
  id: idField,
  value: z.enum(MAINTENANCE_COST_RESPONSIBILITIES)
});

const manualLinkSchema = z.object({
  id: idField,
  buildingId: z.string().trim().max(64).optional().transform((s) => (s ? s : null)),
  unitId: z.string().trim().max(64).optional().transform((s) => (s ? s : null)),
  tenantId: z.string().trim().max(64).optional().transform((s) => (s ? s : null))
});

function detail(id: string) {
  return `/maintenance/${id}`;
}

export async function changeStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(statusSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await changeMaintenanceStatus(ctx, parsed.data.id, parsed.data.to, parsed.data.resolutionNotes);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(parsed.data.id)}?saved=1`);
}

export async function assignAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(assignSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await assignMaintenance(ctx, parsed.data.id, parsed.data.assigneeName);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(parsed.data.id)}?saved=1`);
}

export async function scheduleAppointmentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(appointmentSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await scheduleMaintenanceAppointment(ctx, parsed.data.id, parsed.data.appointmentAt);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(parsed.data.id)}?saved=1`);
}

export async function addNoteAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(noteSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await addMaintenanceNote(ctx, parsed.data.id, parsed.data.note);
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
    await setMaintenanceCost(ctx, parsed.data.id, parsed.data.cost);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(parsed.data.id)}?saved=1`);
}

export async function setCostResponsibilityAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(costResponsibilitySchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await setMaintenanceCostResponsibility(ctx, parsed.data.id, parsed.data.value);
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(parsed.data.id)}?saved=1`);
}

export async function manualLinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(manualLinkSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    const ctx = await requireWritableOwnerContext();
    await manualLinkMaintenance(ctx, parsed.data.id, {
      buildingId: parsed.data.buildingId,
      unitId: parsed.data.unitId,
      tenantId: parsed.data.tenantId
    });
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(parsed.data.id)}?linked=1`);
}

export async function removeLinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get('id') ?? '');
  try {
    const ctx = await requireWritableOwnerContext();
    // Clearing all links returns the ticket to "unlinked" for a fresh manual pass.
    await manualLinkMaintenance(ctx, id, { buildingId: null, unitId: null, tenantId: null });
  } catch (e) {
    return errorState(e);
  }
  redirect(`${detail(id)}?saved=1`);
}
