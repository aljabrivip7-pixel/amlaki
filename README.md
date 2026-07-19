# أملاكي — Amlaki

Bilingual (Arabic-first, RTL) property management SaaS for building owners in Oman and the Gulf.
Owners manage buildings, units, tenants, lease contracts and rent payments; the platform operator
manages owner subscriptions. Every screen answers one question: **who paid, who hasn't, and what
needs my attention?**

## Tech stack

- **Next.js 14 (App Router)** + TypeScript strict, Server Actions for all mutations
- **Tailwind CSS** (logical properties → full RTL/LTR from one stylesheet)
- **Prisma** — SQLite in dev, Postgres-ready (see below)
- **next-intl** — `ar` (default, RTL) and `en`, cookie-based locale, zero hardcoded UI strings
- **Custom credentials auth** — bcrypt (cost 12), DB-backed sessions (hashed tokens),
  httpOnly/SameSite cookies; Server Actions give Origin-checked CSRF protection
- **Zod** on every action input; **vitest** for money/date/lifecycle logic

## Quick start

```bash
npm install
cp .env.example .env        # defaults work for local dev
npm run db:migrate          # creates prisma/dev.db + runs migrations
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

- `DATABASE_URL` — SQLite file in dev, Postgres URL in production
- `AUTH_SECRET` — session/cron secret (generate a long random string)
- `TRIAL_DAYS` (default 14), `GRACE_DAYS` (default 7)
- `EMAIL_DRIVER` — `console` (logs emails to stdout) or `smtp` (+ `SMTP_*` vars; any
  SMTP provider works — Resend, SES, Mailgun all expose SMTP endpoints)
- `STORAGE_DRIVER=local` + `UPLOADS_DIR` — file uploads on disk (S3 swap point below)

## Switching SQLite → Postgres

1. In `prisma/schema.prisma` change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set `DATABASE_URL` to your Postgres connection string.
3. `npx prisma migrate dev` (fresh DB) or `migrate deploy` (CI).

That's the only change. The schema deliberately avoids SQLite-incompatible features:
**enums are modeled as `String` columns validated by Zod** (single source of truth in
`src/lib/enums.ts`), and `Plan.features` is a JSON **string**. Money is integer baisa
(1 OMR = 1000 baisa) everywhere, so no decimal-type differences apply.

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
    storage/      StorageService (local disk; magic-byte sniffing, 10 MB cap)
  app/
    (public)/     login, signup, forgot/reset, change-password
    (owner)/      dashboard, buildings, units, tenants, leases, payments,
                  cheques, notifications, reports, settings
    admin/        platform dashboard, owners, plans, audit log
    api/files     authenticated upload serving (owner-scoped keys)
    api/cron      optional daily lifecycle sweep (Bearer AUTH_SECRET)
messages/         ar.json + en.json — every UI string, incl. WhatsApp templates
```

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

### Security

- bcrypt cost 12; session cookie is httpOnly + SameSite=Lax + Secure (prod), storing only a
  random token whose SHA-256 hash lives in the DB; password change/reset kills all sessions.
- All mutations are Server Actions (Next.js Origin/Host CSRF checks) — no state-changing
  GET/REST endpoints. Login/signup/reset are rate-limited per IP; signup has a honeypot field.
- Every action re-checks role + ownership server-side; client-provided ids are always
  verified against the authenticated owner.
- Security headers (CSP, X-Frame-Options DENY, nosniff, referrer policy) in `next.config.mjs`.
- No secrets in code; `.env.example` documents everything.

## v2 roadmap (deliberately deferred)

- Tenant-facing portal (data model already supports it)
- Thawani payment gateway + auto-renew subscriptions (`renewalMethod=AUTO` enum is ready)
- WhatsApp Business API automation (v1 ships prefilled `wa.me` links only)
- Maintenance requests module
- Email verification at signup
- S3-compatible storage driver (swap `StorageService` implementation)
- Historic occupancy in reports (current occupancy is point-in-time)
