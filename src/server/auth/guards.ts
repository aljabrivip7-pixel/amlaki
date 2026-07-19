// Authorization guards. Every owner page/action goes through
// requireOwnerContext(), which loads the owner profile + subscription and
// computes writability — so tenant isolation and read-only enforcement are
// structural, not per-route discipline.

import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { OwnerProfile, Plan, Subscription, User } from '@prisma/client';
import {
  effectiveSubscriptionStatus,
  isWritable,
  type EffectiveStatus
} from '@/lib/subscription';
import { db } from '../db';
import { env } from '../env';
import { ReadOnlyError } from '../errors';
import { getSessionUser } from './session';

export interface OwnerContext {
  user: User;
  owner: OwnerProfile;
  subscription: Subscription & { plan: Plan };
  effectiveStatus: EffectiveStatus;
  writable: boolean;
}

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== 'ADMIN') redirect('/');
  return user;
}

export const requireOwnerContext = cache(async (): Promise<OwnerContext> => {
  const user = await requireUser();
  if (user.role !== 'OWNER') redirect('/admin');
  if (user.mustChangePassword) redirect('/change-password?forced=1');

  const owner = await db.ownerProfile.findUnique({
    where: { userId: user.id },
    include: { subscription: { include: { plan: true } } }
  });
  if (!owner || !owner.subscription) {
    // Broken account state — sign the user out rather than crash.
    redirect('/login');
  }

  const effectiveStatus = effectiveSubscriptionStatus(
    owner.subscription,
    new Date(),
    env.graceDays
  );

  // Keep the cached status column in sync (cheap, idempotent).
  if (owner.subscription.status !== effectiveStatus) {
    await db.subscription.update({
      where: { id: owner.subscription.id },
      data: { status: effectiveStatus }
    });
    owner.subscription.status = effectiveStatus;
  }

  return {
    user,
    owner,
    subscription: owner.subscription,
    effectiveStatus,
    writable: isWritable(effectiveStatus)
  };
});

/**
 * Same as requireOwnerContext but throws ReadOnlyError unless the
 * subscription allows writes. Call at the top of every mutating service.
 */
export async function requireWritableOwnerContext(): Promise<OwnerContext> {
  const ctx = await requireOwnerContext();
  if (!ctx.writable) throw new ReadOnlyError();
  return ctx;
}
