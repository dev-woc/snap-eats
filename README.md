# snap-eats

Massachusetts healthy incentive finder (statewide HIP vendors from `db/seed/sources/ma-hip-vendors.json`, drawn from 2021–2022 DTA onboarding pages — confirm at dtafinder.com), with a delivery angle (Next.js PWA + Neon Postgres) — not a restaurant-delivery app.
Surfaces HIP (active) and Boston DUFB (**currently suspended**) vendors, plus plain SNAP-accepting retailers. It does **not** process EBT
payments and never collects EBT numbers, PINs or case numbers. Accounts are email-only. See `docs/PRD.md`.

- **Positioning & funding:** [`docs/PRD.md`](docs/PRD.md) (WAY-72 positioning decision) and [`docs/grants.md`](docs/grants.md) (grant research).

## Setup

```bash
npm install
cp .env.example .env        # then set DATABASE_URL (never commit .env)
npm run db:migrate          # applies db/migrations/*.sql, tracked in schema_migrations
npm run db:seed             # idempotent upsert of programs + curated vendors (statewide, cached coordinates)
npm run import:usda -- path/to/usda-retailers.csv   # optional: USDA SNAP Retailer Locator CSV (Boston rows only)
npm run dev
```

Migrate and seed are safe to run repeatedly. `npm run check` runs lint, typecheck, tests (pglite, no DB needed) and build.

## Data notes

- HIP vendors: `db/seed/sources/boston-hip-vendors.json` (22 Boston markets/farm stands/mobile markets/CSA),
  each row with optional per-row `source_url` / `last_verified_at` (defaults to file-level). DUFB stores:
  `db/seed/sources/boston-dufb-stores.json` (eight stores, `status='suspended'`).
- Coordinates (WAY-71): geocoded once via Nominatim / OpenStreetMap and cached in
  `db/seed/sources/geocodes.json` (see its `geocoded_at`). Data © OpenStreetMap contributors, ODbL 1.0
  (http://osm.org/copyright). The app never calls Nominatim at runtime. Re-run manually with
  `npm run geocode:vendors` (1 request/second, custom User-Agent), review the diff, then `npm run db:seed`.
  Vendors without coordinates (no street address, or a match rejected as too imprecise) have
  `geocode_status` = `no_address` / `failed`, are excluded from "near me", and are listed by `db:seed`.
- Seeded vendors dropped from these files are set to `ended` on the next `npm run db:seed` (never deleted).
- WAY-54 re-verification (2026-12-10): live web research performed. HIP: 20 farmers-market/farm-stand rows
  confirmed unchanged against boston.gov; added 2 new sourced rows, Fresh Truck (mobile_market, HQ 176
  Norfolk Ave, Roxbury — https://www.freshtruck.org/pages/weekly-markets) and The Trustees Mobile Market
  Vegetable HIP CSA (csa, Boston distribution via East Boston Neighborhood Health Center —
  https://thetrustees.org/program/mobile-market/). DUFB: re-checked boston.gov (still suspended, page
  last-updated 2026-07-02) and the City's April 2026 flyer, which lists 2 stores beyond the original 6 —
  Brother's Supermarket (776 Dudley St, Dorchester) and Happy Market & Spirits (128 South St, Jamaica
  Plain) — and gave real addresses for all 8. Do not add unverified entries.

## Deploy (Vercel + Neon)

1. Create a Neon project and copy its connection string.
2. Run `DATABASE_URL=<neon url> npm run db:migrate && DATABASE_URL=<neon url> npm run db:seed` locally.
   `db:migrate` applies **every** pending `db/migrations/*.sql` (0001 init, 0002 statewide MA, 0003 geocode
   columns), tracked in `schema_migrations`. `db:seed` upserts statewide HIP vendors with cached coordinates.
   **Re-run both against the prod DB whenever a new migration or seed data ships.** The deploy does not do it for you.
3. Import the repo in Vercel; add `DATABASE_URL` under Project → Settings → Environment Variables.
4. Deploy. No `vercel.json` is needed. `/sw.js` gets `Cache-Control: no-cache` via `next.config.ts`.
   The API routes read the DB live (`force-dynamic`), so data changes need no redeploy.
5. Verify: `npm run verify:prod` (read-only; defaults to https://snap-eats-iota.vercel.app, or pass a base URL
   as an argument or `VERIFY_BASE_URL`). It exits 1 if any check fails.

The connection string lives only in Vercel env vars and a gitignored local `.env`.

### Production data (WAY-188)

Prod showed only Boston and no coordinates because 0002/0003 and the statewide seed were never applied.
Step-by-step fix, verification and rollback: [`docs/ops-prod-data.md`](docs/ops-prod-data.md).
Check prod at any time with `npm run verify:prod`.
