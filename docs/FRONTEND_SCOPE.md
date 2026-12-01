# BAJIGAR 007 implementation scope

The project now has server-backed operations: Prisma 7 with Neon, hashed passwords, email OTP verification through Resend, opaque HttpOnly database sessions, server-side role checks, database-backed auth throttling, admin/demo bootstrap scripts, schedule-enforced prediction APIs, transactional token staking and settlement, audited administrator token adjustment, independent draw generation/correction/finalization, real admin-only participant analytics, and public finalized results. These features require configured Neon and Resend credentials and an applied migration.

The application still requires database and email configuration plus end-to-end production verification. Membership purchases, profile editing, support tickets, and full user-management tools are not implemented. Public charts display only finalized results returned by the server; empty states are shown when no results are available.

No cash wagering, deposits, withdrawals, purchases, cash prizes, or token redemption are supported or intended. Outcomes must remain independent of participant/bet analytics. Keep secrets server-only; never use browser storage or client-submitted role values as authorization. Admin mutations verify a database-backed admin session, validate input, enforce correction/result time rules, and write immutable audit records.

Both Delhi-NCR and Mumbai use the same four daily IST rounds: 06:00–11:45 AM (result at noon), 12:00–02:45 PM (result at 03:00 PM), 03:00–05:45 PM (result at 06:00 PM), and 06:00–10:10 PM (result at 10:10 PM). Server-side correction windows apply to the first three rounds only; Round 4 has no manual correction.
