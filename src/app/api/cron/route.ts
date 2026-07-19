// Optional daily check job: POST /api/cron with "Authorization: Bearer <AUTH_SECRET>".
// The same logic also runs lazily on owner page loads, so this is belt-and-braces
// for real deployments (wire it to any scheduler).

import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { env } from '@/server/env';
import { runLifecycleSweep } from '@/server/services/lifecycle-service';

function secretsMatch(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export async function POST(req: Request) {
  const auth = req.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token || !secretsMatch(token, env.authSecret)) {
    return new NextResponse(null, { status: 401 });
  }
  const result = await runLifecycleSweep();
  return NextResponse.json(result);
}
