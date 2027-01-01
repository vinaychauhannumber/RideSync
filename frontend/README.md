# RideSync on AWS Amplify

React/Vite frontend, AWS Amplify Gen 3 PostgreSQL and managed authentication.
There is no connection to a Supabase service. The AWS SDK itself uses the
open-source PostgREST query builder as a transitive dependency.

## Local development

Use Node 22.12 or later.

```sh
cd frontend
npm ci
cp .env.example .env.local
# Fill in your AWS branch's public URL and publishable key in .env.local.
npm run dev
```

`.env.local` is ignored by Git. Never put AWS access keys or server credentials
in a VITE variable. A missing connection setting shows a setup page instead of
crashing to a blank screen. Localhost must be a trusted auth origin; the repository-root
`amplify.jsonc` allows ports 5173 on localhost and 127.0.0.1.

## Deploy the existing AWS app

Use app `ridesync`, repository `vinaychauhannumber/RideSync`, branch `main`, and
app root `frontend`. Keep `amplify.jsonc` and `migrations/` at the repository root, even though the
frontend build root is `frontend`. The empty `deploy` block preserves the existing
Amplify install/build/output settings. The config is for **Amplify Gen 3**, the console with Database,
SQL Editor and API keys. It is not a Gen 2 `amplify.yml` configuration.

- Install: `npm ci`
- Build: `npm run build`
- Output: `dist`
- Single-page routing: `spa_fallback` is `/index.html`.

Amplify supplies `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` during
build. Vite exposes only those public values to the frontend. Do not hardcode the
production key: previews must use their own branch key.

A deployment applies `migrations/20270101180000_create_ridesync.sql` from the repository
root before publishing the frontend. It creates 11 empty application tables,
access policies and booking/tracking functions. It contains no demo accounts,
seed data, imports, drops, or writes to the managed auth tables. It targets a
fresh backend; don't apply it over an already populated schema.

After merging and deploying, check the Migration and Build logs. Create a new
account through Sign Up, then Sign In. Existing accounts from the old provider
are intentionally not imported. Passwords require at least 8 characters. Signup
doesn't claim an email was sent unless verification is enabled. Password recovery
uses AWS's emailed one-time token; email delivery must be configured in AWS.

Only an AWS operator may make the first account an administrator, using the SQL
Editor after that person has registered:

```sql
update public.profiles set role = 'admin' where id = '<registered user ID>';
```

Browser clients cannot set roles or verification flags. The existing simulated
phone/identity verification controls are not real verification services and
cannot grant verification badges. Connect a trusted verification service before
enabling them. Payment/payout records are read-only from browsers; real payment
processing must run on a trusted server.

## Live refresh and the optional tracking worker

Chat, notifications and tracking read AWS data every 3 seconds while the tab is
visible. Requests obey row-level security. Subscriptions stop and abort in-flight
requests when a screen unmounts. This is polling, not a websocket service.

`tracking-worker.js` is an optional server process, not part of static hosting.
Run it on AWS compute with an execution role permitting `amplifygen3:Connect`
and `signin:CreateOAuth2Token` for this backend. Set `AMPLIFY_BACKEND_URL`,
`AWS_REGION=eu-north-1`, and `TZ` to your ride departure timezone, then run
`npm run tracking-worker`. It creates in-app reminders; it sends no mock emails.
It is not automatically deployed by this frontend configuration.

## Validation

```sh
npm run build
npx playwright install chromium
npm test
# Or use an installed Chrome:
PLAYWRIGHT_CHANNEL=chrome npm test
```

Browser tests mock AWS endpoints: no accounts or data are written to production.
`tests/bootstrap.sql` supplies test-only auth roles and must never run on AWS.
`tests/database.sql` tests the migration against a disposable PostgreSQL 17
instance with test `anon`/`authenticated` roles and an `auth.uid()` function
reading `request.jwt.claim.sub`. It rolls back all fixtures. It verifies private
row isolation, restricted roles/admin verification, seat allocation, overbooking
rejection and booking lifecycle behavior. These tests do not replace a preview
deployment against AWS's managed auth and migration runner.
