'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ActionState } from '@/lib/action-state';
import { MAINTENANCE_ISSUE_TYPES } from '@/lib/enums';
import { rateLimit } from '@/lib/rate-limit';
import { effectiveSubscriptionStatus } from '@/lib/subscription';
import { env } from '../env';
import { AppError } from '../errors';
import {
  createPublicMaintenanceRequest,
  getOwnerBySlug
} from '../services/maintenance-service';
import { getStorageService, MAX_UPLOAD_BYTES } from '../storage';
import { clientIp, errorState, parseForm } from './helpers';

const MAX_PHOTOS = 3;

const schema = z.object({
  slug: z.string().trim().min(1).max(120),
  reporterName: z.string({ required_error: 'v.required' }).trim().min(1, 'v.required').max(120, 'v.tooLong'),
  reporterPhone: z.string({ required_error: 'v.required' }).trim().min(3, 'v.phone').max(40, 'v.phone'),
  buildingId: z.string({ required_error: 'v.required' }).trim().min(1, 'v.required').max(64),
  unitId: z.string({ required_error: 'v.required' }).trim().min(1, 'v.required').max(64),
  issueType: z.enum(MAINTENANCE_ISSUE_TYPES, { errorMap: () => ({ message: 'v.required' }) }),
  issueDescription: z.string().trim().max(2000).optional().transform((s) => (s ? s : undefined)),
  preferredVisitTime: z.string({ required_error: 'v.required' }).trim().min(1, 'v.required').max(160, 'v.tooLong'),
  // Honeypot — bots fill it, humans never see it.
  website: z.string().max(0).optional().or(z.literal(''))
});

export async function submitPublicMaintenanceAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!rateLimit(`pubmnt:${clientIp()}`, 5, 10 * 60 * 1000)) {
    return { status: 'error', message: 'errors.rateLimited' };
  }
  const honeypot = formData.get('website');
  if (typeof honeypot === 'string' && honeypot.trim() !== '') {
    return { status: 'error', message: 'errors.generic' };
  }

  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return parsed.state;
  const data = parsed.data;

  let ticketNumber: string;
  try {
    const owner = await getOwnerBySlug(data.slug);
    if (!owner || !owner.subscription) throw new AppError('errors.notFound');
    // Frozen owners: the public page shows an "unavailable" screen; guard here too.
    const status = effectiveSubscriptionStatus(owner.subscription, new Date(), env.graceDays);
    if (status === 'FROZEN') throw new AppError('maintenance.public.unavailable');

    // Photos: images only, ≤ 3, ≤ 10MB each — saved under the owner's scope.
    const files = formData
      .getAll('photos')
      .filter((f): f is File => f instanceof File && f.size > 0)
      .slice(0, MAX_PHOTOS);
    const storage = getStorageService();
    const photoKeys: string[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) throw new AppError('errors.fileType');
      if (file.size > MAX_UPLOAD_BYTES) throw new AppError('errors.fileTooLarge');
      const stored = await storage.save(
        Buffer.from(await file.arrayBuffer()),
        file.name,
        `owners/${owner.id}/maintenance`
      );
      photoKeys.push(stored.key);
    }

    const result = await createPublicMaintenanceRequest({
      ownerId: owner.id,
      reporterName: data.reporterName,
      reporterPhone: data.reporterPhone,
      buildingId: data.buildingId,
      unitId: data.unitId,
      issueType: data.issueType,
      issueDescription: data.issueDescription,
      preferredVisitTime: data.preferredVisitTime,
      photoKeys
    });
    ticketNumber = result.ticketNumber;
  } catch (e) {
    return errorState(e);
  }

  // Show the confirmation screen with the reference number.
  redirect(`/maintenance-request/${encodeURIComponent(data.slug)}?submitted=${encodeURIComponent(ticketNumber)}`);
}
