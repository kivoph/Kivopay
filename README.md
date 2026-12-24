# KIVOPAY
Your Money. Your Business. One Platform.

Next.js 15 + TypeScript, Tailwind, shadcn-style components, Supabase (Postgres, Auth, Storage, RLS), Recharts.

## Status (read first)
- Database migrations and security rules: **tested** on PostgreSQL 16 with a stand-in for Supabase auth/storage (31 checks).
- Money/date logic: **tested** (3 tests). All TypeScript files parse and local imports resolve.
- **Not yet done:** `npm install`, `npm run build`, type check, or a run in a browser. Expect to fix a few build errors on first install.
- **Not deployed**, and no migration has been applied to any Supabase project.

## 1. Supabase
Use a **new, empty** project (the migrations create tables such as `profiles` that may collide with another app).
1. SQL Editor: run, in order, `supabase/migrations/0001_schema.sql`, `0002_logic_rls.sql`, `0003_seed_storage.sql`.
2. Authentication > URL Configuration: set Site URL to your app URL; add `https://YOUR-APP/auth/callback` and `http://localhost:3000/auth/callback` to Redirect URLs.
3. Authentication > Providers > Email: keep "Confirm email" on. For real users, add your own SMTP (the built-in sender is heavily rate limited).
4. Sign up in the app, then make yourself admin in SQL Editor:
   `update public.profiles set is_admin = true where email = 'you@example.com';`

Never run anything in `supabase/tests/` on a real project.

## 2. Environment variables
| Name | Required | Purpose |
|---|---|---|
| NEXT_PUBLIC_SUPABASE_URL | yes | Project URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | yes | Anon / publishable key (safe in browser; RLS protects data) |
| NEXT_PUBLIC_PAY_GCASH / _MAYA / _BANK | for paid plans | Payment instructions shown to customers |
| ANTHROPIC_API_KEY | no | Real AI answers; billed to you. 30 questions per user per day |
| ANTHROPIC_MODEL | no | Defaults to claude-haiku-5-5 |

No service-role key is used. Never add one with a `NEXT_PUBLIC_` prefix.

## 3. Run locally
    cp .env.example .env.local   # fill in
    npm install
    npm run typecheck && npm test && npm run build
    npm run dev
Commit the generated `package-lock.json`.

## 4. Deploy to Vercel
Push to a GitHub repo, import it in Vercel (framework: Next.js), add the variables above, deploy. Then update the Supabase Site URL and redirect URL. `NEXT_PUBLIC_*` changes need a redeploy.
Vercel's Hobby plan is for non-commercial use; a paid product needs Pro.

## 5. How things work
- **Separation:** every record belongs to one workspace; composite foreign keys block cross-workspace links.
- **No double counting:** a transfer is one row and is never income or expense. Invoice payments are ordinary transactions linked to the invoice, capped at its total. Debt repayments move balances but are excluded from income, expense and budgets.
- **Reports are cash basis:** revenue counts when an invoice is paid, not when issued.
- **Owner's pay:** recording it as a business expense and as personal income is correct, but Combined view shows it in both totals (net is unaffected).
- **Recurring entries and reminders** are generated when the user opens the app. Reminders are in-app only.
- **Subscriptions** are prepaid and manually approved: customer pays by GCash/Maya/bank, submits the reference, admin approves (+1 month). For automatic billing, add a gateway (e.g. PayMongo) webhook that does what `review_payment` does.
- **Downgrade:** data stays readable and deletable; premium writes are blocked by the database.
- **Exports** are a plan feature in the interface only; users can always read their own data.
- Invoices are header totals (no line items or printable invoice yet).
- Admins see accounts, payments and activity (table and action), never financial records.
- Landing page prices are written in `src/app/page.tsx`; update them if you change plan prices.

## 6. Database tests (local Postgres only)
On an empty database run `supabase/tests/local_stub.sql`, the three migrations, then `supabase/tests/rls_test.sql`.

## Before launch
Add a privacy policy and terms (Data Privacy Act of 2012 applies), confirm Supabase backups, and test sign-up, reset password, uploads, exports and admin approval on the live site.
