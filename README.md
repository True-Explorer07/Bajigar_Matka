# BAJIGAR 365 — Frontend Prototype

A responsive Next.js frontend prototype inspired by the supplied mobile reference. It includes a Matka Parchi **free-play simulation UI only**.

## Included screens
- Home
- Login and Sign Up
- Dashboard
- Regional games: Delhi Bazar, Bombay Bazar, Sonari Bazaar
- Regional game detail pages
- My Play
- Results and charts
- Demo points
- Gold and Diamond membership previews
- Profile and support
- Admin overview, Parchi draw, sessions, users, results and audit logs

## Important scope
- Matka Parchi only. No Patti / 52-card game.
- No real-money wagering, deposits, withdrawals, cash payouts, paid prediction credits or cash-convertible points.
- Membership checkout is a placeholder and does not process payments.
- Authentication and all data are demo-only and held in frontend state.
- The admin draw button produces a browser-side demo number. It is **not** a production draw service. A production implementation needs a secured backend, server-side cryptographic randomness, database persistence and independent audit controls.

## Run locally
Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Build
```bash
npm run build
npm start
```

No Supabase, Firebase, cloud account or API credentials are required for this frontend preview.
