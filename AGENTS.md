# Finance Tracker

This is a working multi-user personal budget app. The owner uses it daily. Preserve existing data, account isolation, dashboard layout and financial rules when changing a feature.

Read [README.md](README.md) for local setup and [docs/DEPLOY.md](docs/DEPLOY.md) for releases. The original plan is [docs/Finance_App_Plan.docx](docs/Finance_App_Plan.docx). Ask before deviating if the plan and this guide conflict. Use versioned migrations and pgTAP tests for the database contract. The draft SQL in docs is historical.

Read [Business rules](docs/BUSINESS_RULES.md) before changing product behavior. Whenever a business rule changes, update that document in the same change, including affected examples, edge cases and the reason for the decision. Keep proposed features separate from current behavior.

## Implementation map

- React 19, TypeScript, Vite and React Router. This is a static SPA deployed on Vercel. No custom server or SSR.
- Tailwind, shadcn/ui, Radix and Lucide. Tokens and responsive grid rules live in `src/index.css`. Shared primitives live in `src/components/ui/`.
- Supabase Postgres, Auth, RLS and SQL RPCs. Keep atomic operations in Postgres. Update `src/lib/database.types.ts` with schema changes.
- TanStack Query persists its cache in localStorage. Use JSON-compatible query results. Clear the cache on sign-out and share the authenticated user ID through the existing context. Never persist credentials in application code.
- React Hook Form and Zod Mini for sign-in and expense forms. Reuse `entrySchema.ts` and `PaymentButtons.tsx` for payment options.
- Routes live in `src/App.tsx`. Navigation and the selected month live in `src/app/AppLayout.tsx` and `src/features/months/`. The global expense dialog lives in `src/features/entries/AddEntryDialog.tsx`. Keep queries and mutations in the owning feature folder.

## Commands

Run from the repository root with the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm exec supabase start
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm exec supabase migration new <name>
```

## Dashboard and data flow

- Keep Essencial and Lazer together with the shared Ritmo controls and expandable total. Show the selected month’s statement below the cards. Keep category management and analytics in Metrics. The support region holds Visão do mês, Recorrentes and Planejamento. See `Dashboard.tsx` and `.dash-grid`.
- Save manual entries with Pix, Débito or Crédito. Edit notes and payment methods for individual entries in open months without changing their templates. Order statement rows by `paid_on DESC, created_at DESC, id DESC` and group by payment date. Show indeterminate reserve outflows only under Todos, separately from bucket totals. In Metrics, group by category in registration order (`created_at DESC, id DESC`), including Sem categoria and archived categories with entries. Empty active categories follow alphabetically.
- Metrics payment totals use the selected month's bucket entries, including deposits and excluding bank spends. Group by `payment_method` and put nulls in Não informado. The total must equal the dashboard's spent total. The metrics picker lists recorded months, open and closed. Its arrows skip gaps. The main dashboard can navigate to uncreated months.
- Reuse `useEntries` and target cache invalidation to affected months and ledgers. See `refreshEntry.ts`. Template edits can affect several open months. Avoid effects that depend on a whole mutation result. Ritmo loads one shared query per month and day, with bounded retries and an explicit retry action.

## Domain rules (do not break)

1. **Money is integer cents** (`bigint` in DB, `number` of cents in TS). Never use floats for money. One formatter (`Intl.NumberFormat`, pt-BR, BRL) for display.
2. **Buckets from net income:** `essential = floor(net * essential_pct / 100)`, `fun = floor(net * fun_pct / 100)`, `invest_target = net - essential - fun` (absorbs rounding so the three always sum to net). Default split 50/30/20, configurable. Percentages are snapshotted on the month when it is opened.
3. **Rest per bucket** = bucket budget minus sum of entries in that bucket. There are **no per-category limits**. Rest `>= 0` is available (neutral text), negative is overspent (red). Reserve green for a surplus or positive financial result.
4. **Month total to spend** = `net - invest_target + extras` (extras go entirely to Lazer).
5. **Expected investment** = `invest_target + essential_rest + fun_rest` (leftover flows into investment; overspending reduces it).
6. **Grouping is a query, not stored data.** A category row shows `SUM(amount)` and `COUNT(*)` of its entries and expands to show each entry. Each purchase is always its own row.
7. **Recurrence is template-based and idempotent.** `recurring_templates` hold category, amount and day of month. Opening a month runs `open_month`, which inserts one entry per active template with `ON CONFLICT DO NOTHING` against the partial unique index on `(month_id, recurring_template_id)`. Use `least(day_of_month, last_day_of_month)` for short months. No cron job.
8. **Closing preserves the month and its entries.** Pending fund deletions are settled as described below. `close_month` computes and writes `month_summaries` (month/year, net, spent per bucket, rest, invested), sets `status = 'closed'`, and the month becomes read-only (enforced by a trigger). The next month starts with only recurring entries.
9. **Invested amount** is confirmed by the user at close, defaulting to expected investment. (Open decision: whether to track investments as separate entries.)
10. **Bucket calculation is one pure function:** `computeBuckets(net, split)`. The dashboard, month close and the future simulator all use it. Do not duplicate bucket math anywhere else (components, SQL, scripts), except where `close_month` must reproduce it in SQL, in which case a test must assert both give identical results for every preset.
11. **Splits:** percentage-based over three fixed buckets (essential, fun, invest) in v1. The user can edit the split (e.g. 55/25/20) or pick a preset (50/30/20, 55/25/20, 60/20/20, 70/20/10). Presets are constants in client code, not a table. Percentages must sum to 100. Editing the split on an **open** month is allowed; **closed** months never change.
12. **What-if simulator (post-MVP):** runs client-side with a draft split against the current month's real entries and persists nothing unless the user applies the split.
13. **Other strategy shapes are out of scope for now** (custom bucket count, zero-based, envelopes). If needed later, buckets become user-defined rows referenced by categories; the isolated calculation function keeps that migration contained. Do not build for it in advance.

## Data model (summary)

`profiles`, `budget_settings`, `months`, `categories` (bucket: essential | fun), `entries`, `recurring_templates`, `month_summaries`, `extra_income`, `pace_snapshots`, `funds` (kind: bank | piggy). Every table has `user_id`. Full draft DDL is in Appendix A of the plan; migrations in `supabase/migrations/` are the source of truth.

## Security rules

- **RLS enabled on every table**, policy `(select auth.uid()) = user_id` for both `USING` and `WITH CHECK`. Never create a table without RLS.
- Foreign keys must not allow pointing at another user's rows: use composite FKs `(user_id, id)` or verify ownership in `WITH CHECK`.
- Only the public anon key is used in the client. **The service-role key never goes in client code or the repo.**
- Secrets live in hosting/CI environment variables. Never commit `.env` files; keep `.env.example` with placeholder names only.
- Do not log financial data (amounts, categories, notes) to the console, Sentry or analytics.
- Schema changes go through migrations only. Never edit the production database by hand.

## Design system

- Design tokens as CSS variables (colour, spacing, radius, type scale). Dark mode by redefining tokens.
- Semantic tokens `--positive` and `--negative`; never hardcode green/red in components. Pair colour with an icon or sign.
- NavigationShell owns the five route links. Keep the toggle fixed and push the header and page together. From 768 px up, remember the sidebar preference and keep all five links accessible by icon, name and tooltip when collapsed. On smaller screens collapse on route selection and restore focus to the toggle.
- Show the selected month's status and dates in the header. Keep the dismissible deadline notice in normal flow and identify the latest open month when it differs from the selection. Confirm the target month before closing.
- Measure dashboard breakpoints against the remaining shell width. Stack the buckets below 640 px and place them side by side from 640 px. From 1280 px, use two regions with the support cards on the right. Keep the header and expense form usable at mobile widths. Use a centered dialog from 768 px and a bottom sheet below that width, with one form and shared validation.
- Use tabular numerals for money. Default UI language pt-BR, keep strings i18n-ready for English.

## Testing requirements

- For UI-only or documentation-only commits, skip local Supabase startup, database reset and SQL tests. Match the path filter in `.github/workflows/ci.yml`: every changed path (including deletions and both sides of renames) must be under `src/**/*.tsx`, `src/**/*.css`, `src/assets/**`, `public/**`, `docs/**`, or be `index.html` or a Markdown file. For UI changes, still run `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build`.
- For all other commits, including mixed changes, `.ts` hooks, migrations and SQL tests, run `supabase db reset --local` followed by `supabase test db --local` before committing. Run both if the scope is unclear.
- A reset destroys local data. When the developer has restored a backup, run the reset and tests against an isolated Supabase workdir with a distinct project ID and ports. Verify the target first. Use `pnpm exec supabase migration up --local` for pending migrations on a populated development database.
- Any change to money math, bucket split, recurrence or month close **must ship with tests**.
- Unit: split and rounding, rest and expected-investment formulas, day clamping.
- SQL: `open_month` idempotency, `close_month` values, RLS isolation between two users, closed-month write block.
- Unit: `computeBuckets` is tested for every preset and for rounding edge cases (sums always equal net).
- E2E (add after the first month of real use): sign in, add entry, grouped total updates, close month, history shows summary.

## Conventions

- TypeScript strict mode. No `any` without a comment explaining why.
- Validate all external input with Zod; share schemas between forms and API payloads.
- Prefer small feature folders over global utility dumping grounds.
- Small, focused commits and PRs; every PR runs typecheck, lint, tests and build in CI.
- Do not add dependencies without a clear reason; prefer what is already in the stack.
- Ask before: changing the money model, changing the bucket model (e.g. custom buckets), changing RLS policies, adding a backend service, or switching database.

## Scope and operations

- Budgeting, recurrence, installments, closing/reopening, funds, pace and payment metrics are implemented. PWA installation, realtime subscriptions, charts, CSV import, Playwright, bank sync and the simulator remain ideas. Do not implement them without a request. Keep future notes in ignored `sketches/`.
- Preserve coverage for money math, RLS and idempotent month opening. Keep the backup workflow. Local dumps can include authentication data and multiple users. Keep them outside the repo and never print their contents.
- Vercel and the Supabase GitHub integration deploy independently from `main`. Changes under `supabase/migrations/` or `supabase/tests/` always require a branch and PR. Check pgTAP before merging. Other changes may go directly to main when authorized. Reserve manual `db push` for bootstrap or verified drift repair.
- GitHub Actions schedules keepalive at 06:00 and 18:00 UTC and a data-only backup on Sundays at 04:00 UTC. See [deployment instructions](docs/DEPLOY.md) for secrets and restore precautions. Target zero monthly cost and verify current plan limits before relying on them.

## Database contract (do not undo)

- Clients create, close and reopen months only through the RPCs `open_month(year, month, net, closes_on?, payday_on?)`, `close_month(month_id, invested)` and `reopen_month(month_id)`. Never insert a closed month or change `status` directly.
- `open_month` generates recurring entries only when it creates the month. Calling it for an existing open month returns it unchanged and ignores the net amount and the dates. Change net income and the dates with a normal update on `months`. Deleted generated entries are never brought back. Templates on archived categories are skipped.
- Months are **labelled budget buckets, not date ranges**: `closes_on` (fatura deadline — drives the dismissible `DeadlineBanner` at ≤10/≤5/≤3 days and past due) and `payday_on` are informational only and never force a close. Entries, hand-added extras and deposit `paid_on` carry **no date-in-label constraint** — any date can be recorded into any open month; the user is the discipline. **Money movements** (`deposit_to_fund`, `delete_fund`/`complete_fund` extras + drain entries) instead always target the **latest open month** — `max(year, month)` among `status='open'`, a label rule, not a calendar one (Outubro stays the write-target on Nov 2 until Novembro is opened).
- Templates are created via `create_recurring_template`, which also backfills entries into already-open months: bounded plans into every open month inside their window, unbounded templates only into open months from the creation month onward (a reopened past month never gains a retroactive entry). Closed months are never written to.
- Edit recurring assignments through `edit_recurring_template`. A category determines the bucket. Without one, supply the bucket explicitly. Future entries inherit the template payment method through `entries_copy_recurring_payment`. With `p_apply_open` checked (UI default), update only linked entries in open months. Preserve notes, dates, amounts and installment positions. Never recreate deleted rows or modify closed months.
- **Extra income** (`extra_income` table) is unplanned money received mid-month — it bypasses the split and lands 100% in the fun bucket. Each receipt is its own row (amount, received_on, note), read-only when the month closes, cascades on open-month delete. `close_month` adds the extras total to `fun_budget_cents` and records `month_summaries.extra_income_cents`, so unspent extras still flow into expected investment via fun rest.
- **Installments (parcelas)** are bounded templates: `installments_total` + `first_year`/`first_month` set, or all three null for indefinite recurrence. The installment index is position-based (`months elapsed since first + 1`), not a counter — skipped or backfilled months never shift numbering, and a closed month inside the window is skipped (its installment is never written unless the month is reopened and the entry added manually). Generated entries carry `entries.installment_index` (null for unbounded). Cancel/early payoff = `active = false`; reactivating resumes at the correct position.
- **Funds** (`funds` table, `kind` = bank | piggy) are named reserves outside the month/bucket model. A **deposit** goes through `deposit_to_fund`, which writes one bucket entry per nonzero amount under a get-or-created system category (`Reservas`/`Cofrinhos`) — the bucket is charged at deposit time and the entry carries `fund_flow='in'` to credit the fund (deposits only charge the latest open month). A **bank spend** is an entry with `fund_flow='out'`, `fund_id` and no `category_id`: it bypasses both buckets everywhere (bucket panels, summary, `close_month`) and only works against an active bank. A trigger rejects 'out' entries on piggies or inactive banks and any spend that would drive the balance negative. `fund_balances` is a computed view (in − out), bigint cents. Fund lifecycle: `complete_fund` (banks only) drains the remainder through a balancing 'out' row — optionally mirrored into the latest open month's `extra_income` — stamps `completed_at`, deactivates, and keeps the row + `fund_id` links, so completed banks appear with their full ledger under their month in Histórico; `reopen_fund` un-completes (the drain stays, bank returns at zero). `delete_fund` splits by history: a fund with no 'out' entries is erased for real with the same extras-or-discard drain (extras also target the latest open month; FK nulls `fund_id` on its entries, which keep their rows and `fund_flow` as tombstones); a bank with spends is flagged `deleted_at` + deactivated and anchored to `deleted_in_month_id` (the latest open month at flag time), recoverable via `restore_fund` until `close_month` purges it — only when the closing month IS its anchor (a null anchor purges at the next close); the balance lands in the closing month's extras automatically. Completed funds can't be deleted; completed/deleted funds reject deposits and new entries. Funds have no delete policy — `delete_fund` (SECURITY DEFINER) is the only path.
- **Pace snapshots** (`pace_snapshots`) hold the Ritmo pod's fixed allowance per `(month_id, kind 'day'|'week', scope 'all'|'essential'|'fun', period_start)`: the daily row is fixed for its day, the weekly row (`period_start` = Monday) for its week. Clients create missing current-period rows for all three scopes with a first-write-wins upsert and overwrite all current-period rows via Recalcular — plain client upserts under RLS, no RPC. The pod tracks the latest open month; the bound is `closes_on` ?? the label month's calendar end (overdue clamps to 1 day left). Show daily and weekly remaining values in each bucket, with the combined 'all' scope available under Ritmo total. Identify the tracked month when it differs from the selected budget. Spending counted = bucket entries in that `month_id` with `paid_on` in the window, **excluding `fund_flow='in'`** — deposits shrink the remaining budget via the spent total (so the allowance absorbs them) but never count as the period's spending. Entries logged into an older open month never count. Display = `allowance − (spent_in_period − spent_baseline_cents)`; the baseline stays 0 for period-created rows, while Recalcular stamps it with the window's current spend — so recalculating re-spreads the remaining budget AND restarts the period's counter instead of charging the same spend twice. Negative when busted.
- `close_month` is SECURITY DEFINER and is the only writer of `month_summaries`, which is read-only for clients. `reopen_month` (also SECURITY DEFINER) is the only way back: it deletes the summary row and sets the month open, clearing `closed_at`/`invested_cents`. Re-closing recomputes the summary from current data.
- Closed months and their entries are read-only until reopened via `reopen_month`. A direct client delete of a closed month or entry is rejected. Deleting a recurring template nulls the link on its entries, even in closed months. Deleting an open month cascades its entries.
- `categories.bucket` cannot change once the category has entries. Categories and templates with history are archived or deactivated, not deleted.
- `profiles` and `budget_settings` are created at signup and are select and update only for clients.
- Execute on `open_month`, `close_month`, `reopen_month`, `create_recurring_template`, `edit_recurring_template`, `deposit_to_fund`, `delete_fund`, `complete_fund`, `restore_fund` and `reopen_fund` is granted to `authenticated` only.
- Migrations and pgTAP tests in `supabase/` are the source of truth. Any schema change ships with tests.
