# BAJIGAR 007 implementation scope

The project now has server-backed operations: Prisma 7 with Neon, hashed passwords, email OTP verification through Resend, opaque HttpOnly database sessions, server-side role checks, database-backed auth throttling, admin/demo bootstrap scripts, schedule-enforced prediction APIs, transactional token staking and settlement, audited administrator token adjustment, independent draw generation/correction/finalization, real admin-only participant analytics, and public finalized results. These features require configured Neon and Resend credentials and an applied migration.

The application still requires database and email configuration plus end-to-end production verification. Public monthly charts, membership purchase flow, profile editing, support tickets, and full user-management tools remain illustrative or unimplemented. Never label sample UI content as live data.

No cash wagering, deposits, withdrawals, purchases, cash prizes, or token redemption are supported or intended. Outcomes must remain independent of participant/bet analytics. Keep secrets server-only; never use browser storage or client-submitted role values as authorization. Admin mutations verify a database-backed admin session, validate input, enforce correction/result time rules, and write immutable audit records.

Public schedule (IST) shows morning betting 06:00 AM–01:00 PM with the result at 01:30 PM, and evening betting 01:30–09:00 PM with the result at 09:30 PM. Correction windows are enforced by the server and are not displayed to users.
