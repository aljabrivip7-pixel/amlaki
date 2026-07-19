'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import type { ActionState } from '@/lib/action-state';
import { db } from '../db';
import { getSessionUser } from '../auth/session';
import { profileSchema } from '../validation';
import { errorState, parseForm } from './helpers';

/**
 * Language toggle — works for logged-out visitors (cookie only) and persists
 * per user when logged in. Profile/password stay editable even in GRACE mode
 * (account settings are not property data).
 */
export async function setLocaleAction(formData: FormData): Promise<void> {
  const locale = formData.get('locale') === 'en' ? 'en' : 'ar';
  cookies().set('locale', locale, { path: '/', sameSite: 'lax', maxAge: 365 * 86400 });
  const user = await getSessionUser();
  if (user) {
    await db.user.update({ where: { id: user.id }, data: { locale } });
  }
  revalidatePath('/', 'layout');
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { status: 'error', message: 'errors.generic' };
  const parsed = parseForm(profileSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await db.user.update({
      where: { id: user.id },
      data: { name: parsed.data.name, phone: parsed.data.phone }
    });
  } catch (e) {
    return errorState(e);
  }
  revalidatePath('/', 'layout');
  return { status: 'success', message: 'settings.saved' };
}
