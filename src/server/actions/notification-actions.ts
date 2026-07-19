'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '../auth/guards';
import { markAllRead } from '../services/notification-service';

export async function markAllReadAction(): Promise<void> {
  const user = await requireUser();
  await markAllRead(user.id);
  revalidatePath('/notifications');
  revalidatePath('/', 'layout');
}
