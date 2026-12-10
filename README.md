# snap-eats

Boston, MA SNAP healthy-food incentive finder (Next.js PWA + Neon Postgres). Surfaces HIP (active) and
Boston DUFB (**currently suspended**) vendors, plus plain SNAP-accepting retailers. It does **not** process EBT
payments and never collects EBT numbers, PINs or case numbers. Accounts are email-only. See `docs/PRD.md`.

## Setup

```bash
npm install
cp .env.example .env        # then set DATABASE_URL (never commit .env)
npm run db:migrate          # applies db/migrations/*.sql, tracked in schema_migrations
npm run db:seed             # idempotent upsert of programs + curated vendors
npm run import:usda -- path/to/usda-retailers.csv   # optional: USDA SNAP Retailer Locator CSV (Boston rows only)
npm run dev
```

Migrate and seed are safe to run repeatedly. `npm run check` runs lint, typecheck, tests (pglite, no DB needed) and build.

## Data notes

- HIP vendors must be transcribed from the boston.gov / MA DTA farmers-market lists into `db/seed/data.ts`
  (`hip(...)`) with source URL and verification date. **None are seeded yet** — do not add unverified entries.
- DUFB: the six stores named in PRD §3, all seeded with `status='suspended'`. Flip the `status` column if funding returns.

## Deploy (Vercel + Neon)

1. Create a Neon project and copy its connection string.
2. Run `DATABASE_URL=<neon url> npm run db:migrate && DATABASE_URL=<neon url> npm run db:seed` locally.
3. Import the repo in Vercel; add `DATABASE_URL` under Project → Settings → Environment Variables.
4. Deploy. No `vercel.json` is needed. `/sw.js` gets `Cache-Control: no-cache` via `next.config.ts`.

The connection string lives only in Vercel env vars and a gitignored local `.env`.
