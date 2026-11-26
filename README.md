# BAJIGAR 007 — Frontend Prototype

A responsive Next.js prototype for a Matka Parchi **free-play simulation**. The UI includes synchronized Delhi-NCR and Mumbai markets, Single (0–9) and Jodi (00–99) prediction boards, public illustrative result charts, and demo signup/login screens.

## Run in a new Codespace

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No database or email provider is required for this frontend preview.

## Included prototype features

- BAJIGAR 007 neon/gold identity and responsive mobile-first layout
- Delhi-NCR and Mumbai markets with shared IST schedules: morning free-play 06:00 AM–01:00 PM (correction window 01:00–01:30 PM, result at 01:30 PM); evening free-play 01:30–09:00 PM (correction window 09:00–09:30 PM, result at 09:30 PM)
- Select one or both markets and choose either Single or Jodi free-play
- Public demo results and date-wise monthly charts
- Signup password checklist, show/hide controls, and confirmation matching
- Demo-user and admin-preview links
- Browser-only independent demo draw UI with result correction/finalization preview and admin-only illustrative participant-count charts
- Lightweight CSS loading, homepage entrance, and result reveal animations; reduced-motion preferences are respected

## Production integrations are not connected

- No real-money wagering, cash payouts, deposits, withdrawals, paid predictions, or cash-convertible points.
- Signup/login forms are previews only; they do not create accounts, validate credentials, or persist passwords. “Continue as demo user” stores only a temporary UI flag in the browser session so account screens can be previewed; it is not authentication.
- Email OTP is the intended production verification method, but no email delivery or OTP verification is implemented here. No magic links are used.
- Admin users/passwords must not be stored in frontend code or committed to the repository. Add production admin accounts through a secured backend setup process using environment-provided secrets and password hashing.
- Draws shown here are browser-side demo values. Production draws need a secured server-side service, independent results, persistent records, and audit controls.
- The admin preview uses a separate session-storage display flag, not real authentication. The number-count chart is invented sample data and never controls results; production admin access, correction windows, and actual participant aggregates require server-side authorization and auditing.

## Database connection note

This repository is a frontend-only prototype and does not connect to PostgreSQL or require Prisma. A `P1001` error for `localhost:5432` means a separate backend is trying to reach a PostgreSQL server that is not running at that address (or its connection URL is wrong). For a future backend, start/configure PostgreSQL and set its server-side `DATABASE_URL`; do not add database credentials to `NEXT_PUBLIC_*` variables.
