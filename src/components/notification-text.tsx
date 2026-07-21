// Renders a key-based Notification row in the current locale.

import type { Notification } from '@prisma/client';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatDate, formatMonthYear } from '@/lib/dates';
import { formatOMR } from '@/lib/money';

interface Params {
  unit?: string;
  building?: string;
  tenant?: string;
  amountBaisa?: number;
  daysLate?: number;
  days?: number;
  date?: string;
  year?: number;
  month?: number;
  ticket?: string;
  name?: string;
}

export async function notificationText(n: Notification): Promise<{ title: string; body: string }> {
  const locale = await getLocale();
  const t = await getTranslations('notifications.types');
  let p: Params = {};
  try {
    p = JSON.parse(n.params) as Params;
  } catch {
    p = {};
  }
  const values = {
    unit: p.unit ?? '—',
    building: p.building ?? '—',
    tenant: p.tenant ?? '—',
    amount: p.amountBaisa !== undefined ? formatOMR(p.amountBaisa, locale) : '—',
    daysLate: p.daysLate ?? 0,
    days: p.days ?? 0,
    date: p.date ? formatDate(new Date(`${p.date}T00:00:00`), locale) : '—',
    period:
      p.year !== undefined && p.month !== undefined ? formatMonthYear(p.year, p.month, locale) : '—',
    ticket: p.ticket ?? '—',
    name: p.name ?? '—'
  };
  return {
    title: t(`${n.type}.title`, values),
    body: t(`${n.type}.body`, values)
  };
}
