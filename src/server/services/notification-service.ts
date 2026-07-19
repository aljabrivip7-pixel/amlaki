// System-generated notifications (bell icon). Generation is lazy: it runs on
// dashboard/notifications page load, throttled per owner, and can also be
// triggered by POST /api/cron for real deployments. dedupeKey prevents
// duplicates for the same event.

import { addDays, currentPeriod, toDateInputValue } from '@/lib/dates';
import type { NotificationType } from '@/lib/enums';
import { getLeasePeriodStatus, leaseCoversPeriod } from '@/lib/payment-status';
import { daysUntilEnd, isExpiringSoon } from '@/lib/subscription';
import type { OwnerContext } from '../auth/guards';
import { db } from '../db';
import { getEmailService } from '../email';
import { listActiveLeases } from './lease-service';

const throttle = new Map<string, number>();
const THROTTLE_MS = 10 * 60 * 1000;

async function createIfNew(
  userId: string,
  type: NotificationType,
  dedupeKey: string,
  params: Record<string, string | number>
): Promise<boolean> {
  const existing = await db.notification.findUnique({ where: { dedupeKey } });
  if (existing) return false;
  try {
    await db.notification.create({
      data: { userId, type, dedupeKey, params: JSON.stringify(params) }
    });
    return true;
  } catch {
    return false; // raced with a concurrent request — fine
  }
}

export async function generateOwnerNotifications(ctx: OwnerContext): Promise<void> {
  const last = throttle.get(ctx.owner.id) ?? 0;
  if (Date.now() - last < THROTTLE_MS) return;
  throttle.set(ctx.owner.id, Date.now());

  const today = new Date();
  const period = currentPeriod(today);
  const periodKey = `${period.year}-${period.month}`;
  const leases = await listActiveLeases(ctx);

  for (const lease of leases) {
    const params = {
      unit: lease.unit.unitNumber,
      building: lease.unit.building.name,
      tenant: lease.tenant.fullName,
      amountBaisa: lease.monthlyRentBaisa,
      year: period.year,
      month: period.month
    };
    if (leaseCoversPeriod(lease, period)) {
      const status = getLeasePeriodStatus(lease, lease.payments, period, today);
      if (status.state === 'LATE') {
        await createIfNew(ctx.user.id, 'RENT_LATE', `RENT_LATE:${lease.id}:${periodKey}`, {
          ...params,
          amountBaisa: status.remainingBaisa,
          daysLate: status.daysLate
        });
      } else if (status.state === 'DUE_SOON') {
        await createIfNew(ctx.user.id, 'RENT_DUE_SOON', `RENT_DUE_SOON:${lease.id}:${periodKey}`, {
          ...params,
          amountBaisa: status.remainingBaisa,
          date: toDateInputValue(status.dueDate)
        });
      }
    }
    if (lease.endDate >= today && lease.endDate <= addDays(today, 60)) {
      await createIfNew(ctx.user.id, 'LEASE_EXPIRING', `LEASE_EXPIRING:${lease.id}`, {
        ...params,
        date: toDateInputValue(lease.endDate)
      });
    }
  }

  // Cheques due within 7 days
  const cheques = await db.payment.findMany({
    where: {
      ownerId: ctx.owner.id,
      status: 'PENDING_CHEQUE',
      chequeDate: { gte: today, lte: addDays(today, 7) }
    },
    include: {
      lease: {
        include: {
          tenant: { select: { fullName: true } },
          unit: { include: { building: { select: { name: true } } } }
        }
      }
    }
  });
  for (const cheque of cheques) {
    await createIfNew(ctx.user.id, 'CHEQUE_DUE', `CHEQUE_DUE:${cheque.id}`, {
      unit: cheque.lease.unit.unitNumber,
      building: cheque.lease.unit.building.name,
      tenant: cheque.lease.tenant.fullName,
      amountBaisa: cheque.amountBaisa,
      date: cheque.chequeDate ? toDateInputValue(cheque.chequeDate) : ''
    });
  }

  // Subscription expiring within 5 days → in-app notification + email (once)
  if (isExpiringSoon(ctx.subscription, today)) {
    const key = `SUBSCRIPTION_EXPIRING:${ctx.subscription.id}:${toDateInputValue(ctx.subscription.endDate)}`;
    const created = await createIfNew(ctx.user.id, 'SUBSCRIPTION_EXPIRING', key, {
      date: toDateInputValue(ctx.subscription.endDate),
      days: daysUntilEnd(ctx.subscription, today)
    });
    if (created) {
      const ar = ctx.user.locale === 'ar';
      const dateStr = toDateInputValue(ctx.subscription.endDate);
      await getEmailService()
        .send({
          to: ctx.user.email,
          subject: ar ? 'اشتراكك في أملاكي يوشك على الانتهاء' : 'Your Amlaki subscription is expiring soon',
          text: ar
            ? `مرحباً ${ctx.user.name}،\n\nينتهي اشتراكك بتاريخ ${dateStr}. للتجديد يرجى التواصل معنا لتفادي توقف الخدمة.\n\nفريق أملاكي`
            : `Hello ${ctx.user.name},\n\nYour subscription ends on ${dateStr}. Please contact us to renew and avoid interruption.\n\nThe Amlaki team`
        })
        .catch((e) => console.error('Failed to send expiry email', e));
    }
  }
}

export async function listNotifications(userId: string, limit = 100) {
  return db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit
  });
}

export async function unreadCount(userId: string): Promise<number> {
  return db.notification.count({ where: { userId, readAt: null } });
}

export async function markAllRead(userId: string): Promise<void> {
  await db.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() }
  });
}
