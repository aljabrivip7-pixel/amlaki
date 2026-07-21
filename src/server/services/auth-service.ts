import { createHash, randomBytes } from 'crypto';
import type { User } from '@prisma/client';
import { addDays } from '@/lib/dates';
import type { Locale } from '@/lib/enums';
import { hashPassword, verifyPassword } from '../auth/password';
import { createSession, destroyAllSessions } from '../auth/session';
import { db } from '../db';
import { getEmailService } from '../email';
import { env } from '../env';
import { AppError } from '../errors';
import { generateUniqueOwnerSlug } from './slug-service';

const RESET_TOKEN_MINUTES = 60;

function sha256(s: string): string {
  return createHash('sha256').update(s).digest('hex');
}

export interface SignupInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  locale: Locale;
}

/** Self-signup: creates User + OwnerProfile + Trial subscription, logs in. */
export async function signupOwner(input: SignupInput): Promise<User> {
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) throw new AppError('errors.emailTaken');

  const trialPlan = await db.plan.findUnique({ where: { code: 'TRIAL' } });
  if (!trialPlan) throw new AppError('errors.generic');

  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  const user = await db.user.create({
    data: {
      role: 'OWNER',
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash,
      locale: input.locale,
      ownerProfile: {
        create: {
          slug: await generateUniqueOwnerSlug(input.email.split('@')[0] ?? input.name),
          subscription: {
            create: {
              planId: trialPlan.id,
              startDate: now,
              endDate: addDays(now, env.trialDays),
              status: 'TRIAL',
              renewalMethod: 'MANUAL'
            }
          }
        }
      }
    }
  });

  await createSession(user.id);
  return user;
}

/** Returns the user on success; throws AppError('errors.badCredentials'). */
export async function loginWithPassword(email: string, password: string): Promise<User> {
  const user = await db.user.findUnique({ where: { email } });
  // Always run a hash comparison to keep timing consistent
  const ok = await verifyPassword(password, user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalid');
  if (!user || !ok) throw new AppError('errors.badCredentials');
  if (user.status !== 'ACTIVE') throw new AppError('errors.accountSuspended');
  await createSession(user.id);
  return user;
}

/** Always succeeds from the caller's perspective (no account enumeration). */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.status !== 'ACTIVE') return;

  const token = randomBytes(32).toString('hex');
  await db.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000)
    }
  });

  const link = `${env.appUrl}/reset-password?token=${token}`;
  const ar = user.locale === 'ar';
  await getEmailService().send({
    to: user.email,
    subject: ar ? 'إعادة تعيين كلمة المرور — أملاكي' : 'Reset your password — Amlaki',
    text: ar
      ? `مرحباً ${user.name}،\n\nلإعادة تعيين كلمة المرور الخاصة بك، افتح الرابط التالي (صالح لمدة ٦٠ دقيقة):\n${link}\n\nإذا لم تطلب ذلك فتجاهل هذه الرسالة.`
      : `Hello ${user.name},\n\nTo reset your password, open this link (valid for 60 minutes):\n${link}\n\nIf you didn't request this, ignore this email.`
  });
}

export async function resetPasswordWithToken(token: string, newPassword: string): Promise<void> {
  const record = await db.passwordResetToken.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true }
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new AppError('errors.resetTokenInvalid');
  }
  const passwordHash = await hashPassword(newPassword);
  await db.$transaction([
    db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    db.user.update({
      where: { id: record.userId },
      data: { passwordHash, mustChangePassword: false }
    })
  ]);
  // Log out everywhere
  await destroyAllSessions(record.userId);
}

/** Change password for a logged-in user; logs out all other sessions. */
export async function changePassword(
  user: User,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const ok = await verifyPassword(currentPassword, user.passwordHash);
  if (!ok) throw new AppError('errors.wrongCurrentPassword');
  const passwordHash = await hashPassword(newPassword);
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash, mustChangePassword: false }
  });
  await destroyAllSessions(user.id);
  await createSession(user.id);
}
