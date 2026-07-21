import { randomBytes } from 'crypto';
import { db } from '../db';

/** URL-safe base from a latin string (email local-part works best). */
export function slugifyBase(input: string): string {
  const base = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return base || 'owner';
}

function shortSuffix(): string {
  // 5 lowercase base36 chars — collision-resistant, human-typable
  return randomBytes(4).toString('hex').slice(0, 5);
}

/**
 * A unique, stable owner slug: readable base (from name/email) + short random
 * suffix guaranteeing uniqueness. Retries on the (rare) collision.
 */
export async function generateUniqueOwnerSlug(seed: string): Promise<string> {
  const base = slugifyBase(seed);
  for (let i = 0; i < 6; i++) {
    const candidate = `${base}-${shortSuffix()}`;
    const existing = await db.ownerProfile.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!existing) return candidate;
  }
  // Extremely unlikely fallback
  return `${base}-${randomBytes(8).toString('hex')}`;
}
