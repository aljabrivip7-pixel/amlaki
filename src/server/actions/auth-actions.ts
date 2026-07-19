'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ActionState } from '@/lib/action-state';
import { rateLimit } from '@/lib/rate-limit';
import { getSessionUser, destroyCurrentSession } from '../auth/session';
import {
  changePassword,
  loginWithPassword,
  requestPasswordReset,
  resetPasswordWithToken,
  signupOwner
} from '../services/auth-service';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema
} from '../validation';
import { clientIp, errorState, parseForm } from './helpers';

function setLocaleCookie(locale: string) {
  cookies().set('locale', locale === 'en' ? 'en' : 'ar', {
    path: '/',
    sameSite: 'lax',
    maxAge: 365 * 86400
  });
}

export async function signupAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!rateLimit(`signup:${clientIp()}`, 5, 60 * 60 * 1000)) {
    return { status: 'error', message: 'errors.rateLimited' };
  }
  // Honeypot: bots fill every field; humans never see this one.
  const honeypot = formData.get('website');
  if (typeof honeypot === 'string' && honeypot.trim() !== '') {
    return { status: 'error', message: 'errors.generic' };
  }
  const parsed = parseForm(signupSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await signupOwner({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      password: parsed.data.password,
      locale: parsed.data.locale
    });
    setLocaleCookie(parsed.data.locale);
  } catch (e) {
    return errorState(e);
  }
  redirect('/?welcome=1');
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!rateLimit(`login:${clientIp()}`, 10, 15 * 60 * 1000)) {
    return { status: 'error', message: 'errors.rateLimited' };
  }
  const parsed = parseForm(loginSchema, formData);
  if (!parsed.ok) return parsed.state;
  let destination = '/';
  try {
    const user = await loginWithPassword(parsed.data.email, parsed.data.password);
    setLocaleCookie(user.locale);
    if (user.mustChangePassword) destination = '/change-password?forced=1';
    else destination = user.role === 'ADMIN' ? '/admin' : '/';
  } catch (e) {
    return errorState(e);
  }
  redirect(destination);
}

export async function logoutAction(): Promise<void> {
  await destroyCurrentSession();
  redirect('/login');
}

export async function forgotPasswordAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!rateLimit(`forgot:${clientIp()}`, 5, 15 * 60 * 1000)) {
    return { status: 'error', message: 'errors.rateLimited' };
  }
  const parsed = parseForm(forgotPasswordSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await requestPasswordReset(parsed.data.email);
  } catch (e) {
    return errorState(e);
  }
  // Same response whether or not the account exists (no enumeration)
  return { status: 'success', message: 'auth.forgot.sent' };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!rateLimit(`reset:${clientIp()}`, 10, 15 * 60 * 1000)) {
    return { status: 'error', message: 'errors.rateLimited' };
  }
  const parsed = parseForm(resetPasswordSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await resetPasswordWithToken(parsed.data.token, parsed.data.password);
  } catch (e) {
    return errorState(e);
  }
  redirect('/login?reset=1');
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  const parsed = parseForm(changePasswordSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await changePassword(user, parsed.data.currentPassword, parsed.data.password);
  } catch (e) {
    return errorState(e);
  }
  redirect(user.role === 'ADMIN' ? '/admin' : '/?pw=1');
}
