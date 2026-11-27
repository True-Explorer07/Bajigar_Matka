# BAJIGAR 007

BAJIGAR 007 is a free-play token game for Delhi-NCR and Mumbai. Tokens have no cash value and cannot be purchased, withdrawn, transferred, or redeemed. Results must be generated independently of bet or participant analytics.

## Local development

Requirements: Node.js 20+ and npm.

```bash
npm install
Copy-Item .env.example .env.local
npm run db:generate
npm run dev
```

Development uses `.next-dev`, separate from the `.next` production build output, so running a build does not corrupt an active dev server.

Configure `.env.local` before using account APIs. Use Neon pooled connection string for `DATABASE_URL`, direct connection string for `DIRECT_URL`, a Resend API key and verified sender for email OTP, a random 32+ character `OTP_SECRET`, and the public origin for `APP_URL`. In development, same-origin checks can use the current request origin when `APP_URL` is unset; production requires the configured `APP_URL` to match the public site. Never prefix server secrets with `NEXT_PUBLIC_` or commit `.env.local`.

To show the one-click demo access button on the signup page, set `DEMO_SIGNUP_ENABLED=true` and restart or redeploy. This explicit opt-in works in development and production builds. Each click creates a random temporary profile with 1,000 non-redeemable tokens. The profile, balance, and simulated picks exist only in that browser tab's session storage; no credentials or demo user are written to the database. Signing out or closing the tab clears the demo. Demo access is disabled unless the flag is exactly `true`.

For Netlify, set `DEMO_SIGNUP_ENABLED=true` under **Site configuration → Environment variables**, apply it to the production deploy context (and branch deploy contexts if applicable), then trigger a new deploy. This makes the demo button visible to all visitors on that deployment. The demo is browser-only simulated play: it does not create database records or grant server-side/admin access. These are server-side variables; do not prefix them with `NEXT_PUBLIC_`. Set the flag to `false` or remove it when you no longer want the public demo button.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Apply migrations after configuring Neon:

```bash
npm run db:migrate:dev
```

The generated Prisma client is in `generated/prisma`. Prisma uses the Neon serverless adapter; there is no hard-coded `localhost:5432` dependency. A `P1001` means the configured `DATABASE_URL` host is unreachable or incorrect. Check the Neon pooled URL, network access, and provider status.

The production build runs `prisma generate` before `next build`, so the ignored generated client is available on clean deployment environments. Client generation does not connect to the database; runtime database APIs still require the server environment variables above.

## Authentication setup

Registration creates a user with a hashed password and sends a 6-digit email verification code. Codes expire after 10 minutes, have a limited number of attempts, and are stored only as keyed hashes. Login is blocked until verification. Sessions use random opaque HttpOnly cookies; authorization is derived from the server-side user role. Auth endpoints validate same-origin requests and apply database-backed rate limits.

Create the first administrator only after applying migrations. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12+ characters with mixed case, a number, and a special character), `ADMIN_NAME`, and `ADMIN_NICKNAME` in the private environment, then run:

```bash
npm run db:bootstrap-admin
```

The script refuses to overwrite an existing account, hashes the password, and records the bootstrap event. Never put real admin credentials in source code or commit them.

## Implemented features

- Server-side email/password signup, 6-digit email OTP verification and resend, login/logout, opaque database-backed HttpOnly sessions, role-based authorization, and database-backed per-email throttles.
- Standard OTP signup grants 50 non-redeemable tokens, recorded in the ledger. Explicitly enabled demo access creates a temporary random profile in the current browser session and simulates token spending and picks locally without database credentials or records.
- Scheduled Single/Jodi prediction endpoints for either or both synchronized markets. Both regions share the same IST session window, each stake must be at least 51 tokens, and stake deduction, prediction creation, idempotency, and ledger entries are committed transactionally.
- Independent server-side draw generation during correction windows; reason-required admin corrections; result publication only at/after the scheduled result time; transactional winner settlement (10× Single / 100× Jodi); public finalized results.
- Admin-only token adjustments, participant-count analytics, account listing, and audit history. Participant counts do not influence result generation.
- PostgreSQL constraints enforce user/treasury account identity and non-zero postings; deferred triggers require each wallet entry to match exactly two balanced postings. Ledger and audit rows are immutable to updates/deletes.
- Environment-only admin bootstrap script. Never store real administrator credentials in frontend code or commit them.

## Remaining deployment/feature boundaries

- Database migrations and real email delivery have not been run because this workspace has no Neon or Resend credentials. Configure them locally, apply migrations, and complete an end-to-end account/prediction/draw verification before production.
- Public monthly charts remain illustrative; the market activity, membership purchase flow, editable profile, support form, and full user-management tools are not backed by APIs. They must not be presented as live/functional.
- No payment or cash redemption functionality is included or intended. Tokens have no monetary value.
- Both Delhi-NCR and Mumbai use the same IST schedule: morning betting 06:00 AM–01:00 PM, result 01:30 PM; evening betting 01:30–09:00 PM, result 09:30 PM. Correction windows are enforced server-side and are not shown to users.

## Validation

```bash
npm run db:generate
npm run lint
npx tsc --noEmit
npm run build
```

Database migrations and real email delivery require valid local Neon and Resend configuration; never put their secrets in chat or source control.
