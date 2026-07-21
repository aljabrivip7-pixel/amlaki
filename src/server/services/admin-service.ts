// Platform-admin operations. Every mutating action is recorded in AuditLog.

import { randomBytes } from 'crypto';
import type { User } from '@prisma/client';
import type { z } from 'zod';
import { addDays } from '@/lib/dates';
import {
  effectiveSubscriptionStatus,
  type EffectiveStatus
} from '@/lib/subscription';
import { hashPassword } from '../auth/password';
import { destroyAllSessions } from '../auth/session';
import { db } from '../db';
import { env } from '../env';
import { AppError, NotFoundError } from '../errors';
import type {
  adminCreateOwnerSchema,
  adminRenewSchema,
  adminUpdateOwnerSchema,
  planSchema
} from '../validation';
import { logAudit } from './audit-service';
import { generateUniqueOwnerSlug } from './slug-service';

// --- dashboards & lists ---------------------------------------------------

export async function listOwnersAdmin() {
  const owners = await db.ownerProfile.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: true,
      subscription: { include: { plan: true } },
      _count: { select: { buildings: true } }
    }
  });
  const now = new Date();
  return owners.map((o) => ({
    ...o,
    effectiveStatus: o.subscription
      ? effectiveSubscriptionStatus(o.subscription, now, env.graceDays)
      : ('FROZEN' as EffectiveStatus)
  }));
}

export async function getAdminStats() {
  const owners = await listOwnersAdmin();
  const now = new Date();
  const in7days = addDays(now, 7);

  const counts = { total: owners.length, active: 0, trial: 0, grace: 0, frozen: 0, suspended: 0 };
  const expiringSoon: typeof owners = [];

  for (const o of owners) {
    if (o.user.status === 'SUSPENDED') counts.suspended += 1;
    switch (o.effectiveStatus) {
      case 'ACTIVE':
        counts.active += 1;
        break;
      case 'TRIAL':
        counts.trial += 1;
        break;
      case 'GRACE':
        counts.grace += 1;
        break;
      case 'FROZEN':
        counts.frozen += 1;
        break;
    }
    if (
      o.subscription &&
      o.subscription.endDate <= in7days &&
      (o.effectiveStatus === 'ACTIVE' || o.effectiveStatus === 'TRIAL' || o.effectiveStatus === 'GRACE')
    ) {
      expiringSoon.push(o);
    }
  }
  expiringSoon.sort(
    (a, b) => (a.subscription?.endDate.getTime() ?? 0) - (b.subscription?.endDate.getTime() ?? 0)
  );
  return { counts, expiringSoon };
}

export async function getOwnerAdminDetail(ownerId: string) {
  const owner = await db.ownerProfile.findUnique({
    where: { id: ownerId },
    include: {
      user: true,
      subscription: { include: { plan: true } },
      buildings: { include: { _count: { select: { units: true } } } },
      _count: { select: { tenants: true, leases: true } }
    }
  });
  if (!owner) throw new NotFoundError();
  return {
    ...owner,
    effectiveStatus: owner.subscription
      ? effectiveSubscriptionStatus(owner.subscription, new Date(), env.graceDays)
      : ('FROZEN' as EffectiveStatus)
  };
}

// --- owner lifecycle ------------------------------------------------------

type AdminCreateOwnerInput = z.output<typeof adminCreateOwnerSchema>;

/** Fallback flow: admin creates the account, temp password shown ONCE. */
export async function adminCreateOwner(admin: User, input: AdminCreateOwnerInput) {
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) throw new AppError('errors.emailTaken');
  const plan = await db.plan.findUnique({ where: { id: input.planId } });
  if (!plan) throw new NotFoundError();

  const tempPassword = randomBytes(9).toString('base64url'); // 12 chars
  const passwordHash = await hashPassword(tempPassword);

  const user = await db.user.create({
    data: {
      role: 'OWNER',
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash,
      mustChangePassword: true,
      ownerProfile: {
        create: {
          slug: await generateUniqueOwnerSlug(input.email.split('@')[0] ?? input.name),
          subscription: {
            create: {
              planId: plan.id,
              startDate: new Date(),
              endDate: input.endDate,
              status: plan.isTrial ? 'TRIAL' : 'ACTIVE',
              renewalMethod: 'MANUAL'
            }
          }
        }
      }
    },
    include: { ownerProfile: true }
  });

  await logAudit(admin.id, 'OWNER_CREATED', 'User', user.id, { email: input.email });
  return { user, tempPassword };
}

type AdminUpdateOwnerInput = z.output<typeof adminUpdateOwnerSchema>;

export async function adminUpdateOwner(admin: User, input: AdminUpdateOwnerInput) {
  const user = await db.user.findFirst({
    where: { id: input.ownerUserId, role: 'OWNER' }
  });
  if (!user) throw new NotFoundError();
  await db.user.update({
    where: { id: user.id },
    data: { name: input.name, phone: input.phone }
  });
  await logAudit(admin.id, 'OWNER_UPDATED', 'User', user.id, {});
}

export async function setOwnerStatus(admin: User, ownerUserId: string, status: 'ACTIVE' | 'SUSPENDED') {
  const user = await db.user.findFirst({ where: { id: ownerUserId, role: 'OWNER' } });
  if (!user) throw new NotFoundError();
  await db.user.update({ where: { id: user.id }, data: { status } });
  if (status === 'SUSPENDED') await destroyAllSessions(user.id);
  await logAudit(
    admin.id,
    status === 'SUSPENDED' ? 'OWNER_SUSPENDED' : 'OWNER_REACTIVATED',
    'User',
    user.id,
    {}
  );
}

type AdminRenewInput = z.output<typeof adminRenewSchema>;

/** "Renew" — new endDate + plan; unlocks GRACE/FROZEN accounts instantly. */
export async function renewSubscription(admin: User, input: AdminRenewInput) {
  const subscription = await db.subscription.findUnique({ where: { ownerId: input.ownerId } });
  if (!subscription) throw new NotFoundError();
  const plan = await db.plan.findUnique({ where: { id: input.planId } });
  if (!plan) throw new NotFoundError();

  await db.subscription.update({
    where: { id: subscription.id },
    data: { planId: plan.id, endDate: input.endDate, status: 'ACTIVE' }
  });
  await logAudit(admin.id, 'SUBSCRIPTION_RENEWED', 'Subscription', subscription.id, {
    ownerId: input.ownerId,
    plan: plan.code,
    endDate: input.endDate.toISOString()
  });
}

// --- plans ----------------------------------------------------------------

export async function listPlans(includeInactive = false) {
  return db.plan.findMany({
    where: includeInactive ? {} : { active: true },
    orderBy: { sortOrder: 'asc' }
  });
}

type PlanInput = z.output<typeof planSchema>;

export async function createPlan(admin: User, input: PlanInput) {
  const existing = await db.plan.findUnique({ where: { code: input.code } });
  if (existing) throw new AppError('errors.planCodeTaken');
  const plan = await db.plan.create({
    data: {
      code: input.code,
      nameAr: input.nameAr,
      nameEn: input.nameEn,
      monthlyPriceBaisa: input.monthlyPrice,
      maxBuildings: input.maxBuildings,
      maxUnits: input.maxUnits,
      active: input.active,
      sortOrder: 100
    }
  });
  await logAudit(admin.id, 'PLAN_CREATED', 'Plan', plan.id, { code: plan.code });
  return plan;
}

export async function updatePlan(admin: User, planId: string, input: PlanInput) {
  const plan = await db.plan.findUnique({ where: { id: planId } });
  if (!plan) throw new NotFoundError();
  const clash = await db.plan.findFirst({ where: { code: input.code, id: { not: planId } } });
  if (clash) throw new AppError('errors.planCodeTaken');
  await db.plan.update({
    where: { id: plan.id },
    data: {
      code: input.code,
      nameAr: input.nameAr,
      nameEn: input.nameEn,
      monthlyPriceBaisa: input.monthlyPrice,
      maxBuildings: input.maxBuildings,
      maxUnits: input.maxUnits,
      active: input.active
    }
  });
  await logAudit(admin.id, 'PLAN_UPDATED', 'Plan', plan.id, { code: input.code });
}
