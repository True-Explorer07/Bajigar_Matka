# Full deployment: GitLab, Render, Neon, email, and account testing

This guide deploys the current Next.js app as a Render Node web service, with PostgreSQL on Neon and OTP email through Resend. It uses GitLab's [browser-based Web IDE](https://docs.gitlab.com/user/project/web_ide/) to upload the project files. You do not need GitHub or Git commands for this upload. No database or email secrets belong in GitLab.

## Read this before publishing

The code is deployable, but these current behaviors matter for a real launch:

- Real registration currently gives a user **50 tokens**, which is also the minimum stake per selected market. A new user can place one 50-token market prediction with the signup balance. For a test with both markets selected, the balance must cover both stakes (at least 100 total for two 50-token stakes); an admin can add test tokens.
- Draw creation and publication are **manual admin actions**. The app does not have a scheduled worker that automatically generates and finalizes results. An admin must operate each market, round, and mode. The implemented generated result is independent random selection; this is not a liability-minimizing “Smart House” algorithm.
- Support/forgot-password and membership purchase flows are not implemented. Do not promise these as working services.
- Demo access is browser-only and is not a real registered account. Real signup/login requires Neon and Resend.
- The current database code uses Prisma's Neon adapter. Use Neon for this project as written; a Render PostgreSQL database is not a drop-in replacement unless the app's Prisma adapter/configuration is changed and tested.
- GitLab upload and Render dashboard configuration can be done in a browser. However, this project currently requires one-time `npm run db:migrate` and `npm run db:bootstrap-admin` commands to prepare production data and create the first admin. A fully browser-only deployment would need an alternative, secure admin-provisioning mechanism; do not skip migrations or try to create the admin with ad-hoc SQL.
- **Neon and Resend are both required for the planned real-user launch.** Neon stores accounts/game data; Resend delivers signup email OTPs. An already-verified admin created by the bootstrap script can log in without OTP email, but real user signup cannot be fully tested without Resend.
- Check applicable local laws and obtain appropriate review before making any game publicly available.

## What is already in the repository

- `render.yaml`: Render Blueprint definition for a Node web service.
- `.node-version`: Node.js 22.
- `package.json`: `npm run build` generates Prisma Client before building Next.js.
- `prisma/migrations/`: checked-in database migrations.
- `.env.example`: names of local environment variables; it contains no credentials.

You do not need to hard-code Neon, Render, Resend, or admin credentials into application code. Configure secrets in provider dashboards or a private local `.env.local`.

## Phase 1 — Create a private GitLab project

1. Sign in to GitLab in your browser.
2. Select **New project → Create blank project**.
3. Name it `bajigar-007`, choose **Private** visibility, and leave **Initialize repository with a README** unchecked.
4. Create the project and open **Code → Open in Web IDE**.

## Phase 2 — Upload the project files in the Web IDE

Use the project folder at:

`D:\avanish\.vscode\Full Web Devlopment\matka_hindi_game\by chatgpt\bajigar-007-fullwebsite`

The Web IDE supports multi-file upload into the selected folder. It does not import an entire ZIP as a repository in one action, so upload files in batches by directory:

1. If starting from a ZIP, extract it in Windows first. Open the actual project root—the folder containing `package.json`—not an outer folder that contains another copy of the project.
2. In the GitLab Web IDE Explorer, create the needed folders (`app`, `components`, `lib`, `prisma`, `public`, `scripts`, `tests`, and `docs`).
3. Select each destination folder, right-click, choose **Upload**, and select the files from the matching local project folder. Upload subfolders such as `app/api` and `prisma/migrations` into matching paths. Upload in smaller batches if the browser or network has trouble.
4. Upload root-level project files into the repository root. Include `package.json`, `package-lock.json`, `render.yaml`, `.node-version`, `next.config.ts`, `prisma.config.ts`, `tsconfig.json`, `.gitignore`, `.eslintrc.json`, and `.env.example` (only if it contains placeholders).
5. Do **not** upload `.env.local`, any `.env` containing real secrets, `node_modules`, `.next`, `.next-dev`, or `generated/prisma`. Prisma Client is generated during the Render build.
6. Confirm `package.json`, `prisma/schema.prisma`, and `prisma/migrations` are at the repository root paths. Avoid nesting everything inside a second `bajigar-007` folder.
7. Open **Source Control** in the Web IDE, review the changed files, enter a commit message such as `Upload BAJIGAR 007 app`, and commit to the default branch.
8. Reopen the GitLab project page and verify the committed file tree.

GitLab's [Web IDE documentation](https://docs.gitlab.com/user/project/web_ide/) describes the multi-file upload and browser commit workflow. For future code updates, upload/edit the changed files in the Web IDE and commit them to the branch connected to Render.

## Phase 3 — Create the Neon production database

1. Create a Neon project for production. Use its default branch or create a dedicated production branch. Keep development/test data on a separate project or branch where possible. See [Neon's connection guide](https://neon.com/docs/connect/connect-from-any-app) for the current Console workflow. Do not create a Render Postgres database for the current code configuration.
2. In Neon, open **Connect**, and select the production branch, database, and role.
3. Copy the connection string with **Connection pooling** enabled. This is Render's `DATABASE_URL`.
4. Turn pooling off in the same Connect dialog and copy the direct connection string. This is Render's `DIRECT_URL`.
5. Keep both URLs private. They contain credentials. Do not commit or send them in chat.

The pooled hostname commonly contains `-pooler`; the direct hostname does not. Copy each complete URL, including its query parameters.

## Phase 4 — Set up production email with Resend

1. Create/sign in to Resend and add a domain you control.
2. Add the DNS records Resend provides at your domain's DNS host. Wait until Resend marks the domain verified.
3. Create a production API key in Resend and store it privately.
4. Choose an `EMAIL_FROM` address on the verified domain, such as `BAJIGAR 007 <verify@your-domain.example>`. Replace the example with your real verified sender.
5. Before opening public signup, send a test OTP to an inbox you control and confirm delivery in the mailbox and Resend logs.

## Phase 5 — Create the Render service from GitLab

1. Sign in to Render. In **Account Settings → Git Deployment Credentials**, connect GitLab and authorize the GitLab account that owns the imported project. Render's GitLab integration requires Maintainer or Owner access for automatic deploys; see [Render's Git provider guide](https://render.com/docs/git-provider).
2. In Render, choose **New → Web Service** and select the imported GitLab project.
3. Configure the service:

   | Setting | Value |
   | --- | --- |
   | Runtime | Node |
   | Branch | The GitLab branch containing the verified deployment commit |
   | Root directory | Leave blank if the app files are at the repository root |
   | Build command | `npm ci && npm run build` |
   | Start command | `npm run start` |
   | Health check path | `/` |

   `.node-version` selects Node.js 22. Do not select Static Site; this app requires a Node server for API routes.
4. Create the service. Copy the HTTPS `onrender.com` URL Render assigns to it.
5. In the service's **Environment** settings, add the values in the next section. Then deploy/redeploy so the running service receives them.

You can use Render's Blueprint flow with `render.yaml` instead, but the service still needs its secrets and the exact `APP_URL` entered in Render. Do not put secret values in `render.yaml`.

## Phase 6 — Configure Render environment variables

Add these in the Render service's **Environment** page. Do not include surrounding quotes in the dashboard value.

| Key | Value |
| --- | --- |
| `APP_URL` | Exact public service origin, e.g. `https://your-service.onrender.com` (no trailing slash) |
| `DATABASE_URL` | Neon pooled production URL |
| `DIRECT_URL` | Neon direct production URL for the same branch/database |
| `RESEND_API_KEY` | Production Resend API key |
| `EMAIL_FROM` | Sender address on the verified Resend domain |
| `OTP_SECRET` | A new, unique production secret; never reuse a local/test secret |
| `DEMO_SIGNUP_ENABLED` | `true` to show the browser-only demo button publicly; otherwise `false` |

For this code, use the exact names `OTP_SECRET` and `APP_URL`. Do not substitute `AUTH_SECRET` or `NEXT_PUBLIC_APP_URL`; the app does not read those variables for authentication/origin checks. `RESEND_API_KEY` and `EMAIL_FROM` are required for real signup OTP delivery. Render sets production mode for a deployed Node service; no separate `NODE_ENV` entry is needed for this setup.

Render's Blueprint currently defaults `DEMO_SIGNUP_ENABLED` to `true`. If you do not want public demo access, explicitly change it to `false` in Render and keep the Blueprint value consistent before later Blueprint syncs.

The `APP_URL` must exactly match the deployed HTTPS origin. A mismatch causes auth requests to fail with an origin verification error. After changing environment values, redeploy/restart the service.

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

The production service needs the same database URLs in Render's environment so its auth and game APIs can connect at runtime.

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

1. Open the Render URL over HTTPS. Confirm `/`, `/signup`, `/login`, and `/terms` load.
2. In Render logs, check for startup errors. Confirm Neon is active and that `DATABASE_URL` and `DIRECT_URL` are set in the Render dashboard.
3. Check `https://your-service.onrender.com/api/results` returns a JSON response. An empty results list is normal before the first result is published; a database error is not.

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

- Render automatically deploys pushes to the connected GitLab branch. Review Render build and runtime logs after each deploy.
- For schema changes, add and review a Prisma migration, deploy the code, and apply pending migrations deliberately. Back up or branch the Neon database before risky schema/data changes.
- Keep Neon connection strings, Resend keys, and `OTP_SECRET` private; rotate them if exposed. Changing `OTP_SECRET` invalidates outstanding OTP hashes and should be planned.
- Use a unique strong password for each admin; keep at least two trusted administrators only if operationally needed. Review admin audit history and remove access when it is no longer needed.
- Monitor Neon usage/backups and the Render plan's availability, sleep, resource, and cost limits. Do not assume a free service provides guaranteed 24/7 availability.
- Keep the public Terms and a separate privacy notice accurate and reviewed. Do not describe unsupported features as live.

## Go-live checklist

- [ ] GitLab contains the exact reviewed code and no `.env.local` or secrets.
- [ ] Render runs as a Node web service using the verified GitLab branch.
- [ ] `APP_URL`, Neon URLs, Resend settings, and unique `OTP_SECRET` are set in Render.
- [ ] Production Neon migrations are applied and migration status is clean.
- [ ] Production admin account(s) were bootstrapped in the production database and can log in.
- [ ] A real user can register, receive OTP, verify email, log in, and place a scheduled prediction after receiving sufficient tokens.
- [ ] Admin token adjustment, draw generation, scheduled publication, settlement, and audit history have been tested.
- [ ] You understand results currently require manual admin operation; no automated draw scheduler is included.
- [ ] You have reviewed legal requirements, public terms, privacy, email deliverability, backups, and hosting-plan limits.
