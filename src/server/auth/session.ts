// DB-backed sessions. The cookie holds a random token; only its SHA-256 hash
// is stored, so a leaked database cannot forge sessions. Cookies are
// httpOnly + sameSite=lax + secure (in production). All mutations go through
// Server Actions, which Next.js protects with Origin/Host checks (CSRF).

import { createHash, randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { db } from '../db';

export const SESSION_COOKIE = 'amlaki_session';
const SESSION_DAYS = 30;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt }
  });
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt
  });
}

export async function destroyCurrentSession(): Promise<void> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  cookies().delete(SESSION_COOKIE);
}

/** "Log out everywhere" — used on password change. */
export async function destroyAllSessions(userId: string): Promise<void> {
  await db.session.deleteMany({ where: { userId } });
}

/**
 * The authenticated user for this request, or null. Cached per request.
 * Returns null for expired sessions and suspended users.
 */
export const getSessionUser = cache(async () => {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true }
  });
  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  if (session.user.status !== 'ACTIVE') return null;
  return session.user;
});
