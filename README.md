# أملاكي — Amlaki

Bilingual (Arabic-first, RTL) property management SaaS for building owners in Oman and the Gulf.
Owners manage buildings, units, tenants, lease contracts and rent payments; the platform operator
manages owner subscriptions. Every screen answers one question: **who paid, who hasn't, and what
needs my attention?**

## Tech stack

- **Next.js 14 (App Router)** + TypeScript strict, Server Actions for all mutations
- **Tailwind CSS** (logical properties → full RTL/LTR from one stylesheet)
- **Prisma** — PostgreSQL (Neon on Vercel); enum-free schema for portability
- **next-intl** — `ar` (default, RTL) and `en`, cookie-based locale, zero hardcoded UI strings
- **Custom credentials auth** — bcrypt (cost 12), DB-backed sessions (hashed tokens),
  httpOnly/SameSite cookies; Server Actions give Origin-checked CSRF protection
- **Zod** on every action input; **vitest** for money/date/lifecycle logic

## Quick start

Runs on **PostgreSQL** everywhere. For local dev, point `DATABASE_URL`/`DIRECT_URL` at any
Postgres — a free [Neon](https://neon.tech) project (or a local Postgres) works.

```bash
npm install
cp .env.example .env        # then set DATABASE_URL + DIRECT_URL (Postgres) + AUTH_SECRET
npm run db:migrate          # applies migrations to your database
npm run db:seed             # demo data (prints credentials)
npm run dev                 # http://localhost:3000
```

### Seeded accounts

| Role | Email | Password | State |
|---|---|---|---|
| Platform admin | `admin@amlaki.om` | `Admin@12345` | — |
| Owner | `salim@example.om` | `Owner@12345` | ACTIVE on Standard, 3 buildings, mixed payment states |
| Owner | `muna@example.om` | `Owner@12345` | GRACE (read-only) — expired 2 days ago |

### Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:seed` | Reset + seed demo data |
| `npm test` | Unit tests (money, payment status, subscription lifecycle, plan limits) |
| `npm run typecheck` | `tsc --noEmit` |

## Environment variables

See [.env.example](.env.example) — all documented there. Highlights:

- `DATABASE_URL` — Postgres **pooled** connection (runtime); `DIRECT_URL` — **direct**
  connection (used by `prisma migrate`). On Neon these are the "Pooled" and "Direct" strings.
- `AUTH_SECRET` — session/cron secret (generate a long random string)
- `APP_URL` — public base URL (used to build the public maintenance request links)
- `TRIAL_DAYS` (default 14), `GRACE_DAYS` (default 7)
- `EMAIL_DRIVER` — `console` (logs emails to the function logs) or `smtp` (+ `SMTP_*` vars;
  any SMTP provider works — Resend, SES, Mailgun)
- `STORAGE_DRIVER` — `local` (disk under `UPLOADS_DIR`) or `blob` (Vercel Blob;
  `BLOB_READ_WRITE_TOKEN` auto-set when a Blob store is connected + `BLOB_BASE_URL`)

The schema is portable Postgres: **enums are `String` columns validated by Zod** (single
source of truth in `src/lib/enums.ts`), `Plan.features` is a JSON **string**, and money is
integer baisa (1 OMR = 1000 baisa) — no decimal-type surprises.

## Deploy to Vercel

The app is serverless-ready: Postgres (not a local file) + Vercel Blob (not local disk).

1. **Database — Neon.** Create a free Postgres at [neon.tech](https://neon.tech) (or via the
   Vercel dashboard → Storage → Postgres, which is Neon). Copy the **Pooled** connection
   string (for `DATABASE_URL`, add `&pgbouncer=true`) and the **Direct** string (for
   `DIRECT_URL`).
2. **Blob storage.** In the Vercel project → Storage → create a **Blob** store and connect it.
   Vercel injects `BLOB_READ_WRITE_TOKEN`; copy the store's public base URL into `BLOB_BASE_URL`.
3. **Import the repo** into Vercel (framework auto-detected as Next.js). Set environment
   variables: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (`openssl rand -hex 32`), `APP_URL`
   (your `https://…vercel.app`), `STORAGE_DRIVER=blob`, `BLOB_BASE_URL`, and optionally the
   `EMAIL_DRIVER=smtp` + `SMTP_*` vars so password-reset emails actually send.
4. **Build.** Vercel runs `postinstall` (`prisma generate`) then `vercel-build`
   (`prisma migrate deploy && next build`) — so migrations apply automatically on every deploy.
5. **First data.** Seed once from your machine against the production DB (demo owners +
   admin), or create just an admin:
   ```bash
   # demo dataset (owners salim/muna + admin):
   DATABASE_URL="<pooled>" DIRECT_URL="<direct>" npm run db:seed
   ```
   The seed prints the credentials. For a real launch, seed then delete the demo owners, or
   create only an admin row.

Notes: the in-memory rate limiter and notification throttle reset per serverless instance
(still functional, just per-instance). The optional `/api/cron` lifecycle sweep can be wired
to Vercel Cron; it's not required because subscription status is computed from dates on every
request.

## Architecture

```
src/
  lib/            Pure, unit-tested domain logic (no I/O):
                  money (baisa), dates, phone/WhatsApp, payment-status,
                  subscription lifecycle, plan limits, rate limiter
  server/
    auth/         password hashing, DB sessions, guards (requireAdmin /
                  requireOwnerContext / requireWritableOwnerContext)
    services/     ALL business logic + data access. Owner services take an
                  OwnerContext and filter every query by ctx.owner.id —
                  tenant isolation is structural, not per-route discipline.
    actions/      'use server' actions: Zod parse → service call → redirect;
                  AppError keys map to translated messages
    email/        EmailService (console | smtp)
    storage/      StorageService (local disk | Vercel Blob; magic-byte sniff, 10 MB cap)
  app/
    (public)/     login, signup, forgot/reset, change-password
    (owner)/      dashboard, buildings, units, tenants, leases, payments,
                  cheques, notifications, maintenance, reports, settings
    admin/        platform dashboard, owners, plans, audit log
    maintenance-request/[ownerSlug]   PUBLIC tenant request page (no login)
    api/files     authenticated upload serving (owner-scoped keys)
    api/cron      optional daily lifecycle sweep (Bearer AUTH_SECRET)
messages/         ar.json + en.json — every UI string, incl. WhatsApp templates
```

### Maintenance (self-hosted public intake)

- Each owner has a stable public slug and a tenant-facing page at
  **`/maintenance-request/[ownerSlug]`** (no login). The owner's dashboard shows the full
  URL with a copy button and a printable **QR code** (generated client-side with `qrcode`)
  to post in a building lobby.
- The tenant picks their **building + unit from that owner's own list**, so every request is
  tied to the correct owner/building/unit unambiguously — no matching guesswork. The unit's
  active-lease tenant is linked automatically. Photos (image, ≤3, ≤10 MB) reuse
  `StorageService` and are viewable only by the owner via `/api/files`.
- Anti-abuse: per-IP rate limiting + a honeypot field (no CAPTCHA in v1). A **FROZEN** owner's
  page shows a neutral "temporarily unavailable" message (no billing details exposed).
- Owner workflow (server-validated transitions, each timestamped):
  **New → Scheduled → In Progress → Completed**, with **Cancel** from any open state.
  Completed tickets capture a **cost + notes** (contractor / work done) that power the reports.

### Reports

`/reports` is a hub linking three per-building reports, each with a **This Month / This Year /
Custom Range** control and a print-friendly layout (browser Print/Save-as-PDF, no PDF library):

- **Building performance** — occupancy + vacancy-days-lost, leasing activity (new/ended/
  expiring-in-60-days), rent collected/arrears/collection-rate (by month when multi-month),
  maintenance cost, a simple **net** (rent − maintenance), and a unit-by-unit table.
- **Maintenance** — counts by status and issue type, total + average cost, cost breakdown by
  type, an itemized table, and a CSS bar chart of cost per month.
- **Monthly collection** — the original collected/outstanding/occupancy summary per building.

Both report builders live in the service layer (`getMaintenanceReport`,
`getBuildingPerformanceReport`) so they can back an API or Excel export later.

### Key design decisions

- **Subscription status is computed from dates** (`effectiveSubscriptionStatus`), never
  trusted from the DB — so no cron is required for correctness. The stored column is just a
  cache, refreshed lazily on owner requests and by `POST /api/cron`.
  Lifecycle: ACTIVE/TRIAL → (endDate) → **GRACE** 7 days read-only → **FROZEN** lock screen.
  Admin "Renew" sets a new end date and unlocks instantly.
- **Read-only enforcement is server-side**: every mutating action calls
  `requireWritableOwnerContext()`, which throws unless the subscription allows writes.
  Hidden buttons are cosmetics; the guard is the guarantee.
- **Payment status is derived, not stored**: `getLeasePeriodStatus` (paid / pending cheque /
  due soon / late + days late) and `computeLeaseArrears` (all past-due unpaid periods,
  12-month lookback) are pure functions with tests.
- **Cheques**: recording a CHEQUE payment creates it as `PENDING_CHEQUE`; the Cheques screen
  marks it cleared (→ `PAID`, counted on the cheque date) or bounced (→ `BOUNCED`, never
  counts toward rent).
- **Notifications** are key-based (`type` + params JSON) and rendered in the viewer's locale
  at display time; `dedupeKey` prevents duplicates per lease/period/cheque. Generation runs
  lazily on owner page loads (throttled) and via `/api/cron`.
- **WhatsApp reminders** are plain `wa.me` links with a polite Arabic template from the
  translation files (tenants' likely language; v1 has no per-tenant language field).
- **Uploads** are stored under opaque owner-scoped keys and served only through
  `/api/files/...` with session + ownership checks; file type is verified by magic bytes.
- **Admin-created accounts** get a temp password shown exactly once and
  `mustChangePassword=true` (forced change on first login). Self-signups never see it.
- **Tenant-portal-ready**: tenants are first-class rows (not lease fields) with their own
  contact identity; adding a portal later means adding a `User` link on `Tenant` — no
  schema rewrites.
- **Maintenance intake is self-hosted** (no third-party form service): the per-owner public
  slug identifies the owner from the URL, and the building/unit picker is scoped to that
  owner, so requests are attributed with zero ambiguity. Ticket numbers (`MNT-YYYY-######`)
  come from an atomic `Counter` row inside a transaction.

### Security

- bcrypt cost 12; session cookie is httpOnly + SameSite=Lax + Secure (prod), storing only a
  random token whose SHA-256 hash lives in the DB; password change/reset kills all sessions.
- All mutations are Server Actions (Next.js Origin/Host CSRF checks) — no state-changing
  GET/REST endpoints. Login/signup/reset are rate-limited per IP; signup has a honeypot field.
- Every action re-checks role + ownership server-side; client-provided ids are always
  verified against the authenticated owner.
- Security headers (CSP, X-Frame-Options DENY, nosniff, referrer policy) in `next.config.mjs`.
- No secrets in code; `.env.example` documents everything.

## What's built

- Buildings, units, tenants, leases, rent payments + post-dated cheques
- Owner dashboard (collected / arrears / occupancy / expiring) + attention list
- **Self-hosted public maintenance intake** (`/maintenance-request/[ownerSlug]`) with QR code,
  owner maintenance operations center, and manual status workflow with per-ticket cost
- **Reporting module**: per-building maintenance report and full building-performance report
  (occupancy, leasing, rent, maintenance, net) + monthly collection summary — print-friendly
- Manual subscription lifecycle (trial → active → grace read-only → frozen); platform admin
- Bilingual Arabic-first RTL / English LTR throughout

## v2 roadmap (deliberately deferred)

- Tenant-facing portal / login (data model already supports it)
- Thawani payment gateway + auto-renew subscriptions (`renewalMethod=AUTO` enum is ready)
- WhatsApp Business API automation (v1 ships prefilled `wa.me` links only)
- Email verification at signup
- S3-compatible storage driver (swap `StorageService` implementation)
- Excel / CSV export of reports (report builders already return structured data)
- Editable owner slug in the admin panel (auto-generated + unique today)
