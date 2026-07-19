// Serves uploaded files (contracts, ID copies) with auth + ownership checks.
// Keys look like "owners/<ownerId>/contracts/<file>"; an owner can only read
// their own prefix, the admin can read everything.

import { NextResponse } from 'next/server';
import { getSessionUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { getStorageService } from '@/server/storage';

export async function GET(_req: Request, { params }: { params: { key: string[] } }) {
  const user = await getSessionUser();
  if (!user) return new NextResponse(null, { status: 401 });

  const key = params.key.join('/');
  if (key.includes('..')) return new NextResponse(null, { status: 400 });

  if (user.role !== 'ADMIN') {
    const owner = await db.ownerProfile.findUnique({ where: { userId: user.id } });
    if (!owner || !key.startsWith(`owners/${owner.id}/`)) {
      return new NextResponse(null, { status: 403 });
    }
  }

  try {
    const { buffer, mimeType } = await getStorageService().read(key);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': mimeType,
        'Content-Disposition': 'inline',
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
