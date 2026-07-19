// Daily lifecycle sweep — also runs lazily via the owner layout, so a cron is
// optional in small deployments. POST /api/cron triggers it explicitly.

import { toDateInputValue } from '@/lib/dates';
import {
  daysUntilEnd,
  effectiveSubscriptionStatus,
  isExpiringSoon
} from '@/lib/subscription';
import { db } from '../db';
import { getEmailService } from '../email';
import { env } from '../env';

export interface LifecycleResult {
  checked: number;
  statusUpdates: number;
  expiryNotices: number;
}

export async function runLifecycleSweep(): Promise<LifecycleResult> {
  const now = new Date();
  const subs = await db.subscription.findMany({
    include: { owner: { include: { user: true } }, plan: true }
  });

  let statusUpdates = 0;
  let expiryNotices = 0;

  for (const sub of subs) {
    const effective = effectiveSubscriptionStatus(sub, now, env.graceDays);
    if (sub.status !== effective) {
      await db.subscription.update({ where: { id: sub.id }, data: { status: effective } });
      statusUpdates += 1;
    }

    // 5-day expiry notice: in-app notification + email, deduped per endDate
    if (isExpiringSoon(sub, now) && sub.owner.user.status === 'ACTIVE') {
      const user = sub.owner.user;
      const dedupeKey = `SUBSCRIPTION_EXPIRING:${sub.id}:${toDateInputValue(sub.endDate)}`;
      const existing = await db.notification.findUnique({ where: { dedupeKey } });
      if (!existing) {
        await db.notification.create({
          data: {
            userId: user.id,
            type: 'SUBSCRIPTION_EXPIRING',
            dedupeKey,
            params: JSON.stringify({
              date: toDateInputValue(sub.endDate),
              days: daysUntilEnd(sub, now)
            })
          }
        });
        const ar = user.locale === 'ar';
        const dateStr = toDateInputValue(sub.endDate);
        await getEmailService()
          .send({
            to: user.email,
            subject: ar
              ? 'اشتراكك في أملاكي يوشك على الانتهاء'
              : 'Your Amlaki subscription is expiring soon',
            text: ar
              ? `مرحباً ${user.name}،\n\nينتهي اشتراكك بتاريخ ${dateStr}. للتجديد يرجى التواصل معنا لتفادي توقف الخدمة.\n\nفريق أملاكي`
              : `Hello ${user.name},\n\nYour subscription ends on ${dateStr}. Please contact us to renew and avoid interruption.\n\nThe Amlaki team`
          })
          .catch((e) => console.error('expiry email failed', e));
        expiryNotices += 1;
      }
    }
  }

  return { checked: subs.length, statusUpdates, expiryNotices };
}
