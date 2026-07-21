// Server-to-server webhook: Google Apps Script POSTs a maintenance submission
// here. Authenticated only by the X-Maintenance-Webhook-Secret header (no
// interactive user session). Idempotent on externalSubmissionId.

import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { env } from '@/server/env';
import { ingestGoogleFormSubmission } from '@/server/services/maintenance-ingest';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 128 * 1024; // 128 KB is ample for a form row + Drive links

const payloadSchema = z.object({
  schemaVersion: z.number().optional(),
  source: z.literal('google_forms').optional(),
  externalSubmissionId: z.string().trim().min(1).max(300),
  submittedAt: z.string().trim().max(60).optional(),
  reporterName: z.string().trim().min(1).max(200),
  reporterPhone: z.string().trim().min(3).max(40),
  building: z.string().trim().min(1).max(300),
  unit: z.string().trim().min(1).max(300),
  issueType: z.string().trim().min(1).max(200),
  issueDescription: z.string().trim().max(4000).optional().or(z.literal('')),
  photoUrls: z.array(z.string().trim().max(2000)).max(20).optional(),
  preferredVisitTime: z.string().trim().min(1).max(200),
  rawAnswers: z.record(z.unknown()).optional()
});

function secretsMatch(provided: string, expected: string): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function json(body: unknown, status: number) {
  return NextResponse.json(body, { status });
}

export async function POST(req: Request) {
  // 1. Secret header — reject before doing any work.
  const provided = req.headers.get('x-maintenance-webhook-secret') ?? '';
  if (!secretsMatch(provided, env.maintenanceWebhookSecret)) {
    return json({ ok: false, error: 'unauthorized' }, 401);
  }

  // 2. JSON only, with a body size guard.
  const contentType = req.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return json({ ok: false, error: 'unsupported_media_type' }, 415);
  }

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return json({ ok: false, error: 'invalid_body' }, 400);
  }
  if (raw.length > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'payload_too_large' }, 413);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const result = payloadSchema.safeParse(parsedJson);
  if (!result.success) {
    return json(
      { ok: false, error: 'invalid_payload', fields: result.error.issues.map((i) => i.path.join('.')) },
      400
    );
  }
  const data = result.data;

  // 3. Ingest (idempotent).
  try {
    const ingest = await ingestGoogleFormSubmission({
      externalSubmissionId: data.externalSubmissionId,
      submittedAt: data.submittedAt,
      reporterName: data.reporterName,
      reporterPhone: data.reporterPhone,
      building: data.building,
      unit: data.unit,
      issueType: data.issueType,
      issueDescription: data.issueDescription || undefined,
      photoUrls: data.photoUrls ?? [],
      preferredVisitTime: data.preferredVisitTime,
      rawAnswers: data.rawAnswers
    });

    return json(
      {
        ok: true,
        duplicate: ingest.duplicate,
        ticketId: ingest.ticketId,
        ticketNumber: ingest.ticketNumber,
        linkingStatus: ingest.linkingStatus
      },
      ingest.duplicate ? 200 : 201
    );
  } catch (e) {
    // Log safely on the server — never echo internals or the secret to callers.
    console.error('[maintenance-webhook] ingestion failed:', e instanceof Error ? e.message : e);
    return json({ ok: false, error: 'server_error' }, 500);
  }
}

// Any non-POST method is not allowed.
export async function GET() {
  return json({ ok: false, error: 'method_not_allowed' }, 405);
}
