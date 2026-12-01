# BAJIGAR 007

BAJIGAR 007 is a number-selection game for Delhi-NCR and Mumbai. Review the site's Terms & Conditions for the rules on demo access, tokens, predictions, and results.

## Local development

Requirements: Node.js 20+ and npm.

For deployment, follow the [full GitLab + Render deployment guide](./docs/FULL_DEPLOYMENT_GUIDE.md). For local Neon and `.env.local` setup details, see [Environment and Neon setup](./docs/ENVIRONMENT_SETUP.md).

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

## Deploy to Render

This project is a Next.js **Node web service**, not a static site. The included `render.yaml` is a Render Blueprint for a web service; `.node-version` selects Node.js 22. To deploy from GitLab, connect the GitLab repository in Render and either create a Blueprint from `render.yaml` or create a Node web service with these commands:

```text
Build: npm ci && npm run build
Start: npm run start
Health check: /
```

In the Render service's Environment settings, configure `APP_URL` as the exact public origin (for example `https://your-service.onrender.com`), `DATABASE_URL` with the Neon pooled connection string, `DIRECT_URL` with the Neon direct connection string, `RESEND_API_KEY`, and `EMAIL_FROM` using a sender verified by Resend. Generate a unique `OTP_SECRET` with the command above. `DEMO_SIGNUP_ENABLED=true` exposes the session-only demo button to every visitor; set it to `false` or remove it to disable demo access. Do not commit credentials or put secrets in `render.yaml`.

Before accepting registrations, apply the database migrations once using the production database credentials in a private local `.env.local`:

```bash
npm run db:migrate
```

Then create the first administrator once by setting `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, and `ADMIN_NICKNAME` in that private environment and running `npm run db:bootstrap-admin`. Never run the admin bootstrap as part of the build or on every deploy. Redeploy after setting or changing service environment variables. Complete the end-to-end checks below before public launch.

## Authentication setup

Registration creates a user with a hashed password and sends a 6-digit email verification code. Codes expire after 10 minutes, have a limited number of attempts, and are stored only as keyed hashes. Login is blocked until verification. Sessions use random opaque HttpOnly cookies; authorization is derived from the server-side user role. Auth endpoints validate same-origin requests and apply database-backed rate limits.

Create the first administrator only after applying migrations. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12+ characters with mixed case, a number, and a special character), `ADMIN_NAME`, and `ADMIN_NICKNAME` in the private environment, then run:

```bash
npm run db:bootstrap-admin
```

The script refuses to overwrite an existing account, hashes the password, and records the bootstrap event. Never put real admin credentials in source code or commit them.

## Implemented features

- Server-side email/password signup, 6-digit email OTP verification and resend, login/logout, opaque database-backed HttpOnly sessions, role-based authorization, and database-backed per-email throttles.
- Standard OTP signup grants 50 tokens, recorded in the ledger. Explicitly enabled demo access creates a temporary random profile in the current browser session and simulates token spending and picks locally without database credentials or records.
- Scheduled Single/Jodi prediction endpoints for either or both synchronized markets. Both regions share the same IST session window, each stake must be at least 50 tokens, and stake deduction, prediction creation, idempotency, and ledger entries are committed transactionally.
- Independent server-side draw generation during correction windows; reason-required admin corrections; result publication only at/after the scheduled result time; transactional winner settlement (10× Single / 100× Jodi); public finalized results.
- Admin-only token adjustments, participant-count analytics, account listing, and audit history. Participant counts do not influence result generation.
- PostgreSQL constraints enforce user/treasury account identity and non-zero postings; deferred triggers require each wallet entry to match exactly two balanced postings. Ledger and audit rows are immutable to updates/deletes.
- Environment-only admin bootstrap script. Never store real administrator credentials in frontend code or commit them.

## Remaining deployment/feature boundaries

- Production migrations and end-to-end email/account/prediction/draw verification have not been performed as part of this deployment preparation. Configure the production services, apply migrations, and complete those checks before public launch.
- Public charts display only finalized results returned by the server. Membership purchases, market activity, profile editing, support tickets, and full user-management tools are not implemented.
- Both Delhi-NCR and Mumbai share four IST rounds: 06:00–11:45 AM (result noon), 12:00–02:45 PM (result 03:00 PM), 03:00–05:45 PM (result 06:00 PM), and 06:00–10:10 PM (result 10:10 PM). Admin correction windows apply to Rounds 1–3 only; Round 4 uses an independent result with corrections disabled.

## Validation

```bash
npm run db:generate
npm run lint
npx tsc --noEmit
npm run build
```

Database migrations and real email delivery require valid local Neon and Resend configuration; never put their secrets in chat or source control.
