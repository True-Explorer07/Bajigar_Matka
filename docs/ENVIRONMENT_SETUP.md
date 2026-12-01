# Environment and Neon setup

## Do I need Neon in production?

Yes, for the deployed app's real backend. Registration, email verification, login, account balances, predictions, results, and administrator tools use PostgreSQL. Configure a production database before enabling those features or accepting real registrations.

Neon is not required just to compile the site or open the public UI. A browser-only demo can run without creating database accounts, but it does not test registration, email verification, server-side predictions, admin access, or persisted results. Do not treat a successful build or demo as proof that production authentication works.

Use separate Neon projects or branches for development/testing and production when possible. This prevents test migrations or data from affecting production. The local app and Vercel production deployment must point at the intended database for the relevant environment.

## 1. Create a Neon database

1. Sign in to [Neon](https://console.neon.tech/) and create a project.
2. Choose a project name and region. Create or use the default branch, database, and role.
3. In the Neon Console, click **Connect** and choose the correct project, branch, database, and role.
4. Copy the connection string with **Connection pooling** enabled. This pooled URL is for `DATABASE_URL`, which the app uses for runtime database requests.
5. In the same Connect dialog, turn **Connection pooling** off and copy the direct connection string. This direct URL is for `DIRECT_URL`, used by Prisma migrations.
6. Keep both URLs private. They contain database credentials; do not paste them in chat, commit them, or put them in screenshots.

The pooled hostname commonly includes `-pooler`; the direct hostname does not. Copy the complete strings exactly, including their query parameters. Do not manually edit the username, password, hostname, database, or SSL options.

## 2. Configure local `.env.local` for testing

From the project directory in PowerShell:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

In the `.env.local` file, replace the empty values with your own values:

```dotenv
APP_URL=http://localhost:3000
DATABASE_URL="paste-the-Neon-pooled-connection-string-here"
DIRECT_URL="paste-the-Neon-direct-connection-string-here"
RESEND_API_KEY="your-Resend-API-key"
EMAIL_FROM="BAJIGAR 007 <verified-sender@your-domain.example>"
OTP_SECRET="paste-a-new-random-secret-here"
DEMO_SIGNUP_ENABLED=false
```

Use a sender address verified in Resend for `EMAIL_FROM`. To generate a strong OTP secret without printing or sharing database credentials, run:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Copy the generated value into `OTP_SECRET`. Keep the quotes around connection strings and values containing spaces or special characters. Do not put `ADMIN_PASSWORD` in a committed file. If you need to bootstrap a local test admin, enter its `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, and `ADMIN_NICKNAME` in this ignored `.env.local` only.

The project `.gitignore` excludes `.env.local`. Still check `git status` before committing and never upload this file. Avoid opening a terminal or file pane while sharing screenshots if credentials are visible.

## 3. Apply migrations and run local tests

The following command creates/updates tables in the database referenced by `DIRECT_URL`. Use only the development/test Neon branch for this step:

```powershell
npm run db:migrate:dev
npm run dev
```

Open `http://localhost:3000`. To verify a regular account, create it through `/signup`, receive the OTP in the configured email inbox, verify it, then sign in through `/login`. To verify an administrator, bootstrap the test admin once as described below, then sign in through `/login`.

The demo button is optional and is controlled by `DEMO_SIGNUP_ENABLED`. It uses browser session storage only and cannot validate the database or email setup.

## 4. Configure production on Vercel

Do **not** include `.env.local` or any file containing real secrets in the ZIP. Upload the project ZIP through [Vercel Drop](https://vercel.com/drop) while signed in, and let Vercel detect the Next.js framework. After the initial deployment creates the project, open **Project Settings → Environment Variables** and add the production runtime variables individually:

| Variable | Production value |
| --- | --- |
| `APP_URL` | Exact public HTTPS origin of the Vercel production domain, with no trailing slash, e.g. `https://your-project.vercel.app` |
| `DATABASE_URL` | Neon pooled connection string for the production database/branch |
| `RESEND_API_KEY` | Production Resend API key |
| `EMAIL_FROM` | Sender address verified with Resend |
| `OTP_SECRET` | New random secret, unique to production; never reuse the local value |
| `DEMO_SIGNUP_ENABLED` | `true` to show the browser-only demo button to every visitor, otherwise `false` |

Set these in Vercel's environment settings, not in source files. Select **Production** as the environment. Do not copy production database or email secrets into Preview deployments; use a separate test Neon branch and separate test credentials if you later decide to test authentication on previews. After changing environment variables, redeploy by dropping the updated project folder onto the existing Vercel project. Confirm `APP_URL` exactly matches the active production domain because production authentication checks the request origin. Vercel Drop projects are not Git-connected, so code changes do not deploy automatically.

Select **Node.js 22.x** in the Vercel project's **Settings → Build and Deployment**. The project also declares Node 22.x in `package.json`. Vercel detects Next.js from `package.json` at the ZIP's project root; leave the Output Directory at its default and use `npm run build` if entering a custom build command. The build script generates Prisma Client before building. No `vercel.json` is required.

`DIRECT_URL` is used by Prisma migration commands, not by the deployed app's runtime database adapter. Keep the production direct URL private in your local `.env.local` while applying migrations; do not expose it to Vercel functions unless you have a separate operational need.

Before opening registration to users, apply production migrations once from a trusted local project checkout:

```powershell
npm run db:migrate
```

Run this from a trusted local machine with the **production** database's `DIRECT_URL` loaded privately in `.env.local`. Double-check that it points to the production database before running it. Do not use `db:migrate:dev` against production.

## 5. Create administrator accounts

Admin users are stored in the database; creating one does not happen automatically during a deploy. To create the first admin, set these values privately in `.env.local` while `DATABASE_URL` points to the database where that admin should exist:

```dotenv
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD="use-a-unique-strong-password"
ADMIN_NAME=Administrator Name
ADMIN_NICKNAME=AdminNickname
```

The password must be at least 12 characters and include lowercase, uppercase, a number, and a special character. Then run:

```powershell
npm run db:bootstrap-admin
```

For production, make sure the command connects to the **production** database before running it. To add another administrator, use a different email and nickname and run the command again with the same database selected. The script refuses to overwrite an existing account. Do not put admin credentials in Vercel's build command, source code, or a public deployment file.

## Troubleshooting

- **`P1001` / database unreachable:** verify that `DATABASE_URL` and `DIRECT_URL` are copied from the intended Neon project/branch and are not empty or expired. Check Neon project/compute status and network access.
- **Prisma says the connection URL is empty:** confirm that `.env.local` is in the project root and that `DIRECT_URL` has a value. Prisma CLI loads this file for local commands.
- **Signup email is not received:** verify the Resend API key, verified sender/domain, recipient inbox, and Resend delivery logs.
- **Request origin could not be verified in production:** set `APP_URL` to the exact public origin, including `https://`, and redeploy.
- **Build succeeds but account APIs fail:** the build does not prove that the production database or email provider is reachable; configure and verify the runtime services separately.
