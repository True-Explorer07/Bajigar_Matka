# Full deployment: ZIP, Vercel Drop, Neon, email, and account testing

This guide deploys the current Next.js app by uploading a ZIP through [Vercel Drop](https://vercel.com/drop), with PostgreSQL on Neon and OTP email through Resend. You do not need Git, GitLab, GitHub, or the Vercel CLI to upload and deploy the app. No database or email secrets belong in the ZIP.

## Read this before publishing

The code is deployable, but these current behaviors matter for a real launch:

- Real registration currently gives a user **50 tokens**, which is also the minimum stake per selected market. A new user can place one 50-token market prediction with the signup balance. For a test with both markets selected, the balance must cover both stakes (at least 100 total for two 50-token stakes); an admin can add test tokens.
- Draw creation and publication are **manual admin actions**. The app does not have a scheduled worker that automatically generates and finalizes results. An admin must operate each market, round, and mode. The implemented generated result is independent random selection; this is not a liability-minimizing “Smart House” algorithm.
- Support/forgot-password and membership purchase flows are not implemented. Do not promise these as working services.
- Demo access is browser-only and is not a real registered account. Real signup/login requires Neon and Resend.
- The current database code uses Prisma's Neon adapter. Use Neon for this project as written; another PostgreSQL provider is not a drop-in replacement unless the app's Prisma adapter/configuration is changed and tested.
- Vercel Drop upload and Vercel dashboard configuration can be done in a browser. However, this project currently requires one-time `npm run db:migrate` and `npm run db:bootstrap-admin` commands to prepare production data and create the first admin. These commands need a local project folder and terminal; do not skip migrations or try to create the admin with ad-hoc SQL.
- **Neon and Resend are both required for the planned real-user launch.** Neon stores accounts/game data; Resend delivers signup email OTPs. An already-verified admin created by the bootstrap script can log in without OTP email, but real user signup cannot be fully tested without Resend.
- Check applicable local laws and obtain appropriate review before making any game publicly available.

## What is already in the repository

- `package.json`: `npm run build` generates Prisma Client before building Next.js.
- `package.json`: Node.js 22.x is specified for the Vercel build and functions.
- `prisma/migrations/`: checked-in database migrations.
- `.env.example`: names of local environment variables; it contains no credentials.

You do not need to hard-code Neon, Vercel, Resend, or admin credentials into application code. Configure secrets in provider dashboards or a private local `.env.local`.

## Phase 1 — Prepare a clean project ZIP

Use the project folder at:

`D:\avanish\.vscode\Full Web Devlopment\matka_hindi_game\by chatgpt\bajigar-007-fullwebsite`

1. Open the actual project root—the folder containing `package.json`—not an outer folder containing another copy of the project.
2. In File Explorer, open that project root and create a ZIP from the **contents** of the folder so that `package.json` is at the ZIP's top level.
3. Do **not** include `.env.local`, any `.env` containing real secrets, `node_modules`, `.next`, `.next-dev`, `generated/prisma`, or `.vercel`. Prisma Client is generated during the Vercel build. `.env.example` may be included only if it contains placeholders.
4. Open the ZIP and confirm it contains `package.json`, `package-lock.json`, `prisma/schema.prisma`, and `prisma/migrations` at the top-level project paths—not inside an extra nested project folder.
5. Keep the ZIP private. It contains your application source even after you exclude secrets.

## Phase 2 — Deploy the ZIP with Vercel Drop

1. Sign in to [Vercel](https://vercel.com/) and open [Vercel Drop](https://vercel.com/drop).
2. Drag the ZIP onto the page, or choose the ZIP file to upload.
3. Select your Vercel team, enter a project name such as `bajigar-007`, and select **Deploy**.
4. Vercel detects the Next.js framework and builds the uploaded source. The project is full-stack; do not configure it as a static export.
5. When deployment finishes, open the new project in the Vercel dashboard. Confirm the deployment uses Node.js 22.x; `package.json` also specifies Node.js 22.x.

Vercel Drop supports signed-in framework projects and ZIP uploads. See [Vercel's Drop guide](https://vercel.com/docs/drop). A Drop project is not connected to Git, so code changes do not deploy automatically. To update it later, sign in and drop the updated project folder onto the existing Vercel project.

## Phase 3 — Create the Neon production database

1. Create a Neon project for production. Use its default branch or create a dedicated production branch. Keep development/test data on a separate project or branch where possible. See [Neon's connection guide](https://neon.com/docs/connect/connect-from-any-app) for the current Console workflow.
2. In Neon, open **Connect**, and select the production branch, database, and role.
3. Copy the connection string with **Connection pooling** enabled. This is `DATABASE_URL` for the Vercel production environment.
4. Turn pooling off in the same Connect dialog and copy the direct connection string. This is `DIRECT_URL` for local Prisma migration commands.
5. Keep both URLs private. They contain credentials. Do not put them in the ZIP or send them in chat.

The pooled hostname commonly contains `-pooler`; the direct hostname does not. Copy each complete URL, including its query parameters.

## Phase 4 — Set up production email with Resend

1. Create/sign in to Resend and add a domain you control.
2. Add the DNS records Resend provides at your domain's DNS host. Wait until Resend marks the domain verified.
3. Create a production API key in Resend and store it privately.
4. Choose an `EMAIL_FROM` address on the verified domain, such as `BAJIGAR 007 <verify@your-domain.example>`. Replace the example with your real verified sender.
5. Before opening public signup, send a test OTP to an inbox you control and confirm delivery in the mailbox and Resend logs.

## Phase 5 — Configure the Vercel project

Open the project created by Vercel Drop. The build script already runs `prisma generate && next build`; Vercel detects Next.js and runs its server/API routes as Vercel Functions. Leave the Output Directory at its default. No custom server command or `vercel.json` is needed. See Vercel's [Drop guide](https://vercel.com/docs/drop) and [Next.js guide](https://vercel.com/docs/frameworks/full-stack/nextjs).

## Phase 6 — Configure Vercel environment variables

In the Vercel project, open **Settings → Environment Variables** and add these values to the **Production** environment. Do not include surrounding quotes in dashboard values.

| Key | Production value |
| --- | --- |
| `APP_URL` | Exact production HTTPS origin, e.g. `https://your-project.vercel.app` (no trailing slash) |
| `DATABASE_URL` | Neon pooled production URL |
| `RESEND_API_KEY` | Production Resend API key |
| `EMAIL_FROM` | Sender address on the verified Resend domain |
| `OTP_SECRET` | New unique production secret; do not reuse a local/test secret |
| `DEMO_SIGNUP_ENABLED` | `true` to show the browser-only demo button publicly; otherwise `false` |

For this code, use the exact names `OTP_SECRET` and `APP_URL`. Do not substitute `AUTH_SECRET` or `NEXT_PUBLIC_APP_URL`; the app does not read those variables for authentication/origin checks. `RESEND_API_KEY` and `EMAIL_FROM` are required for real signup OTP delivery. Vercel sets production mode automatically.

The `DIRECT_URL` is used by local Prisma migration commands, not by the deployed app's runtime database adapter. Keep the production direct URL private in your local `.env.local`; the Vercel runtime needs the pooled `DATABASE_URL`.

Use **Production** scope for live credentials. Do not expose production database or email secrets to Preview deployments. If you want to test Preview deployments, use a separate Neon test branch and test Resend credentials, and configure an origin that matches that Preview deployment.

The `APP_URL` must exactly match the active production HTTPS origin. If you attach a custom domain later, update `APP_URL` to that domain and redeploy. A mismatch causes auth requests to fail with an origin verification error.

After adding or changing environment variables, redeploy so the deployment uses them. For this ZIP-based project, use Vercel Drop to upload the updated project folder to the existing project.

### Optional: add a custom domain

1. In Vercel, open **Project → Settings → Domains** and add the domain you own.
2. Follow the DNS records Vercel displays at your domain registrar and wait for Vercel to verify the domain and enable HTTPS.
3. Change `APP_URL` in the Vercel **Production** environment to the exact canonical domain (for example `https://www.example.com`, with no trailing slash) and redeploy.
4. Verify signup/login using that domain; authentication checks the browser's origin against `APP_URL`.

## Phase 7 — Apply production database migrations

The build command generates Prisma Client but **does not** apply database migrations. Apply them once before accepting registrations:

1. On your trusted local computer, open the project root's ignored `.env.local`.
2. Temporarily set `DIRECT_URL` to the Neon **production direct URL** and `DATABASE_URL` to the matching Neon **production pooled URL**. Do not share the file or screen while its secrets are visible.
3. Double-check that both URLs point to production, not a test branch.
4. In a project terminal, run:

   ```powershell
   npm run db:migrate
   npx prisma migrate status
   ```

5. Confirm the migrations report as applied. `npm run db:migrate` uses Prisma's production-safe `migrate deploy`; do not use `npm run db:migrate:dev` on production.
6. Remove production database credentials from the local file when finished or replace them with development/test URLs. Never commit `.env.local`.

The Vercel Production environment needs `DATABASE_URL` so its auth and game APIs can connect at runtime.

## Phase 8 — Create the first production administrator

This step creates an admin in whichever database is specified by `DATABASE_URL`. Verify it is the **production** Neon database before running it.

1. In the private local `.env.local`, set `DATABASE_URL` to the production pooled URL and set:

   ```dotenv
   ADMIN_EMAIL=your-admin-email@example.com
   ADMIN_PASSWORD="a-unique-password-of-at-least-12-characters"
   ADMIN_NAME=Your Name
   ADMIN_NICKNAME=YourUniqueNickname
   ```

2. Use a password with at least 12 characters, lowercase and uppercase letters, a number, and a special character.
3. Run this once:

   ```powershell
   npm run db:bootstrap-admin
   ```

4. The script creates an already email-verified admin and does not print the password. Remove the `ADMIN_*` values from `.env.local` afterward.
5. To create a second admin, use a different email and nickname and run the command again with the same production database selected. Do not run admin bootstrap on every deploy.

The admin account persists across deployments because it is stored in Neon. It will not exist in production if you created it only in a local or test database.

## Phase 9 — Verify production signup, user login, admin login, and gameplay

Do these checks yourself before sharing the public URL. Use inboxes and accounts you control.

### Public site and database

1. Open the Vercel production URL over HTTPS. Confirm `/`, `/signup`, `/login`, and `/terms` load.
2. In Vercel's deployment logs, check for build/runtime errors. Confirm Neon is active and that the production environment has `DATABASE_URL`.
3. Check `https://your-project.vercel.app/api/results` returns a JSON response. An empty results list is normal before the first result is published; a database error is not.

### Real user

1. Go to `/signup` and register with a real test email you control and a unique nickname.
2. Retrieve the email OTP, including checking spam, and enter it on the verification screen.
3. Go to `/login` and sign in with that user's email and password. Confirm the user dashboard loads and shows the starting balance.
4. The starting balance is 50 tokens, equal to the minimum stake for one selected market. To test both markets at once or make multiple predictions, sign in as admin, open the admin controls, select the test account, and add tokens with a reason (for example, add 1,000 for testing).
5. Sign back in as the user, open a market while its IST betting round is open, select Single or Jodi, and place a prediction. To test both markets at once, the user must have at least the sum of both stakes.
6. Confirm the prediction appears in the user's play history and the balance decreases by the expected stake per selected market.

### Admin

1. Go to `/login` and sign in with the bootstrapped admin email/password.
2. Confirm you reach the admin area and can see the user account, token adjustment controls, draw controls, and audit history.
3. Make an admin token adjustment to the test account and verify the user's displayed balance changes.
4. Test draws only at the permitted IST times. For Rounds 1–3, generate during the 15-minute correction window after betting closes, and publish at or after the scheduled result time. Round 4 can be generated at or after 10:10 PM and cannot be manually corrected.
5. For a complete win/settlement test, use a controlled test period and verify the prediction status and balance after publishing. Each market, round, and mode has its own draw. Do not invent/publish results outside the server's allowed time rules.

Both regions share these IST betting/result windows:

| Round | Betting | Result |
| --- | --- | --- |
| 1 | 06:00–11:45 AM | 12:00 PM |
| 2 | 12:00–02:45 PM | 03:00 PM |
| 3 | 03:00–05:45 PM | 06:00 PM |
| 4 | 06:00–10:10 PM | 10:10 PM |

## Phase 10 — Ongoing maintenance

- Vercel Drop projects are not connected to Git and do not deploy automatically when files change. For each code update, drop the updated project folder onto the existing project and review the deployment/build logs.
- For schema changes, add and review a Prisma migration, deploy the code, and apply pending migrations deliberately. Back up or branch the Neon database before risky schema/data changes.
- Keep Neon connection strings, Resend keys, and `OTP_SECRET` private; rotate them if exposed. Changing `OTP_SECRET` invalidates outstanding OTP hashes and should be planned.
- Use a unique strong password for each admin; keep at least two trusted administrators only if operationally needed. Review admin audit history and remove access when it is no longer needed.
- Monitor Neon usage/backups and Vercel's plan, function, bandwidth, and cost limits.
- Keep the public Terms and a separate privacy notice accurate and reviewed. Do not describe unsupported features as live.

## Go-live checklist

- [ ] The uploaded ZIP contains the reviewed project source and no `.env.local` or secrets.
- [ ] Vercel Drop builds the Next.js app using Node.js 22.x.
- [ ] `APP_URL`, Neon pooled `DATABASE_URL`, Resend settings, and unique `OTP_SECRET` are set in Vercel Production.
- [ ] Production Neon migrations are applied and migration status is clean.
- [ ] Production admin account(s) were bootstrapped in the production database and can log in.
- [ ] A real user can register, receive OTP, verify email, log in, and place a scheduled prediction after receiving sufficient tokens.
- [ ] Admin token adjustment, draw generation, scheduled publication, settlement, and audit history have been tested.
- [ ] You understand results currently require manual admin operation; no automated draw scheduler is included.
- [ ] You have reviewed legal requirements, public terms, privacy, email deliverability, backups, and hosting-plan limits.
