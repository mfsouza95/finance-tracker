# Deploying to production

Production uses Vercel, Supabase and GitHub Actions. For an existing environment, start at [Day-to-day deploys](#4-day-to-day-deploys). The initial setup below is for a new project.

## 1. Supabase cloud project

1. Create a project at https://supabase.com/dashboard (any name; pick the
   closest region, e.g. `sa-east-1`). Save the **database password** it asks
   you to set — you need it in the next step and for the backup secret.

2. Find your **project ref**: it is the subdomain of your project URL —
   `https://abcdefgh.supabase.co` → ref is `abcdefgh`. It is also in
   Project Settings → General.

3. From the repo root, link and push the schema:

   ```bash
   pnpm supabase link --project-ref abcdefgh   # asks for the DB password from step 1
   pnpm supabase db push                        # lists migrations, asks to confirm
   ```

   `db push` applies every migration in `supabase/migrations/` — all tables,
   RLS policies, triggers and RPCs ship together, nothing manual. The pgTAP
   files under `supabase/tests/` never run against prod, and `seed.sql` only
   applies to local `db reset`.

   > The **Project URL** and **publishable key** you copied are NOT used by
   > the CLI — they go into the hosting env vars in step 2 below.
   > `supabase link` authenticates with your Supabase login, not the API key.

4. Auth URL config — in the dashboard: **Authentication → URL Configuration**:
   - Site URL: your prod domain (e.g. `https://finance.example.com`)
   - Redirect URLs: add `https://<your-domain>/**` — both the magic link and
     Google OAuth send the user back to `window.location.origin`, so the
     deployed origin must be allow-listed or the redirect bounces to Site
     URL / fails. Keep `http://localhost:5175` listed so local dev keeps
     working.

5. Google sign-in — **Authentication → Sign In / Providers → Google**:
   - In Google Cloud Console: create a project → APIs & Services → OAuth
     consent screen (External, fill app name/email) → Credentials → Create
     Credentials → **OAuth client ID** → type "Web application".
   - Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`
     (Supabase shows the exact URL on the provider settings page). For local
     dev also add `http://127.0.0.1:54321/auth/v1/callback`.
   - Paste the Client ID + Client Secret into the Supabase provider form and
     enable it. Done — the "Entrar com Google" button is already in the app.
   - For the local stack, set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and
     `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` as env vars before
     `pnpm supabase start` (config.toml reads them via `env(...)`); or just
     test Google sign-in on prod — one credential set works for both if you
     list both callback URLs.

6. Email + password — **Authentication → Sign In / Providers → Email**:
   - The app has sign-in + create-account built in. Two prod settings to pick:
   - **Confirm email**: on by default in prod (off locally). On = signup sends
     a confirmation link and the app shows "confirme o e-mail"; off = signup
     logs straight in. Either works — off is friendlier for a small group,
     on is better hygiene.
   - **Password minimum length**: default 6, matches the form's validation.
   - Note: signup/confirmation emails go through the same rate-limited free
     SMTP as magic links — Google sign-in remains the most reliable path.

## 2. Hosting (Vercel in production)

The app is a static SPA — any static host works. Build command `pnpm build`,
output dir `dist`.

**Cloudflare Pages** (free): Workers & Pages → Create → import the repo.
Framework preset "Vite". Set the env vars below in Settings → Environment
variables.

**Vercel** (free): New Project → import the repo, framework auto-detected.
Set the env vars under Environment Variables.

Environment variables for the build (both hosts):

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

SPA rewrites ship in `vercel.json` (deep links like `/historico` need to
fall back to `index.html`). For Cloudflare Pages use a `_redirects` file
with `/*  /index.html  200` instead.

## 3. GitHub secrets (for the scheduled workflows)

Repo → Settings → Secrets and variables → Actions:

| Secret | Value |
| --- | --- |
| `SUPABASE_URL` | `https://<ref>.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | publishable key |
| `SUPABASE_DB_URL` | Dashboard **Connect** button → "Session pooler" URI: `postgresql://postgres.<ref>:<db-password>@aws-0-<region>.pooler.supabase.com:5432/postgres` — use the pooler (GitHub runners have no IPv6 for a direct `db.<ref>` connection) and session mode specifically (port 5432, not the transaction pooler on 6543 — pg_dump needs a session). If the DB password contains URL-reserved characters (`@ # % & / + = : ?`), percent-encode it (`@`→`%40`, `#`→`%23`, `%`→`%25`, `&`→`%26`, `+`→`%2B`, `/`→`%2F`, `:`→`%3A`, `?`→`%3F`, `=`→`%3D`) or the dump fails with `failed to parse connection string`. |

- [Keepalive](../.github/workflows/keepalive.yml) queries Supabase REST at 06:00 and 18:00 UTC. Check the workflow logs if requests fail.
- [Backup](../.github/workflows/backup.yml) runs Sundays at 04:00 UTC or on manual dispatch. It produces a data-only SQL artifact with 90-day retention. The schema comes from migrations.

Treat artifacts as sensitive. A dump can contain multiple users, identity records, password hashes and session tokens. Keep it outside the repository. Only restore trusted data to an empty, isolated local database with compatible migrations. Preserve user IDs for RLS and exclude live sessions and refresh tokens. Verify ownership links, sign in through local Auth and check user isolation before testing. Never reset a restored instance to run CI checks.

## 4. Day-to-day deploys

Changes on `main` trigger two independent deployments. Vercel builds the frontend and the Supabase GitHub integration applies pending migrations. A successful frontend build alone does not confirm the database deployment.

1. Use a branch and PR for every change under `supabase/migrations/` or `supabase/tests/`. Include pgTAP coverage and update the TypeScript database types. Keep the migration compatible with the previous frontend during rollout.
2. Check [CI](../.github/workflows/ci.yml) before merging. The database step is skipped for UI-only and documentation-only changes. Other changes such as UI or documentation may go directly to main when authorized.
3. After merging, verify the Supabase migration history and Vercel deployment separately. Smoke-test sign-in and the affected feature without writing test data to production.
4. Reserve manual `db push` for initial setup or confirmed drift. If a migration fails, compare the deployed schema and migration history with the repository before taking action. Never assume an existing column means the whole migration ran.

## 5. First prod login

Prefer "Entrar com Google" — it skips email deliverability entirely. Magic
links still work but go through Supabase's rate-limited free SMTP. Either
way the signup trigger creates `profiles` + `budget_settings` automatically,
then open the current month. If a redirect 404s, check the URL allow-list in
step 1.4 first — it is almost always that.
