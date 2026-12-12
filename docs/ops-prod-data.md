# Ops runbook: apply statewide + geocoded data to production (WAY-188)

**Symptom (prod, https://snap-eats-iota.vercel.app):** every vendor has `lat: null, lng: null`,
`/api/cities` returns only `["Boston"]`, and "Use my location" never returns results.

**Cause:** migrations `0002_statewide_ma.sql` (WAY-85: drop the Boston-only city constraint, widen the
lat/lng range to all of MA) and `0003_vendor_geocode.sql` (WAY-71: `geocode_source`, `geocoded_at`,
`geocode_status` columns), plus the statewide + geocoded seed, were never applied to the production Neon DB.
The app code is already deployed. Only the data is missing.

**Fix:** run `db:migrate` then `db:seed` against the prod `DATABASE_URL`. No code change and no redeploy are needed.

---

## 0. Prerequisites

- Node + `npm install` in a checkout of `main` that includes WAY-71/85/188. The seed reads
  `db/seed/sources/*.json` from the working tree, so the checkout determines what gets written.
- **Prod `DATABASE_URL`.** Get it from Vercel (Project → Settings → Environment Variables → `DATABASE_URL`)
  or from the Neon console (Project → Connection Details). Use the same database Vercel's Production
  environment points at.
  - **Never commit it.** Pass it inline (`DATABASE_URL='postgres://…' npm run …`) or put it in the
    gitignored `.env`. Note that the scripts read `process.env.DATABASE_URL` and do **not** load `.env` themselves,
    so if you use `.env`, export it first (for example `set -a; . ./.env; set +a`).
  - To keep the URL out of shell history, export it in the current shell
    (`read -rs DATABASE_URL && export DATABASE_URL`) and drop the inline prefix in the commands below.
- **Back up first (recommended):** in the Neon console create a **branch** of the production branch
  (Branches → Create branch, from "head"), named for example `pre-way-188`. This is a copy-on-write snapshot
  you can restore from (see [Rollback](#rollback)).

## 1. "Before" check (expected to FAIL)

```bash
npm run verify:prod
```

This is read-only. It makes three GETs against `https://snap-eats-iota.vercel.app`. To target another
deployment, use `npm run verify:prod -- https://other.example` or `VERIFY_BASE_URL=https://other.example npm run verify:prod`.
It exits `0` only if every check passes, otherwise `1`.

Expected output in the current prod state (exit code 1):

```
FAIL cities: expected more than one distinct city, got 1 (Boston) -- statewide migration/seed likely not applied
FAIL coordinates: 0 of N vendors have coordinates -- geocode migration/seed likely not applied
FAIL nearby: no vendors near the query point -- coordinates likely missing in DB
3 of 3 checks failed.
```

## 2. Apply migrations

```bash
DATABASE_URL='<prod>' npm run db:migrate
```

What it does (`scripts/migrate.ts` → `applyMigrations` in `src/lib/migrate.ts`):

- Creates `schema_migrations` if missing, reads the names already recorded there, and applies every
  `db/migrations/*.sql` **not yet recorded**, in filename order.
- Each file runs in its own `BEGIN … COMMIT` together with its `schema_migrations` insert. A failing file
  rolls back on its own, and nothing is recorded for it.
- Idempotent: re-running prints `No pending migrations.`

Expected output: `Applied: 0002_statewide_ma.sql, 0003_vendor_geocode.sql`.
If it prints only `0003…`, then `0002` was already applied. That is fine.

## 3. Seed (statewide vendors + cached coordinates)

```bash
DATABASE_URL='<prod>' npm run db:seed
```

What it does (`db/seed/run.ts` → `db/seed/seed.ts`, data from `db/seed/data.ts`):

- An idempotent upsert of incentive programs and the curated vendors: Boston HIP, statewide MA HIP from
  `db/seed/sources/ma-hip-vendors.json`, and Boston DUFB. Coordinates and `geocode_status` come from the
  committed cache `db/seed/sources/geocodes.json`. **No network calls.** It is safe to re-run.
- Seeded vendors that were removed from the source files are set to `ended` (never deleted).

Expected output (with the cache as committed for WAY-188: 35 vendors in 6 cities, 28 with coordinates):

```
Seed complete. vendors: <total rows in vendors table>
[geocode] 7 vendors have no coordinates: Chinatown Farmers Market (failed: …); … (no_address: no street address in source data); …
```

The `[geocode] … vendors have no coordinates` warning is **expected**. Those vendors have no street
address in the source data, or their geocode was rejected as too imprecise. They are stored with
`lat/lng = NULL` and `geocode_status = 'no_address' | 'failed'`, still appear in the list and city
filter, and are excluded only from "near me". This is not an error. The total includes any non-seed rows
(for example a USDA import), so it can be higher than 35.

## 4. (Optional) Refresh the geocode cache

**Not required for this fix.** Only do this if `geocodes.json` is stale or vendors were added to the source files.

```bash
npm run geocode:vendors
```

- It does **not** need `DATABASE_URL` and does not touch any database. It reads `db/seed/sources/*.json`,
  queries Nominatim (https://nominatim.openstreetmap.org, OSM usage policy: at most 1 request per second, identifying
  User-Agent; the script waits about 1.1 s between requests and retries once on 429/503) and **overwrites**
  `db/seed/sources/geocodes.json`.
- Then review the diff (`git diff db/seed/sources/geocodes.json`) for moved or newly failed points,
  commit it through a PR, and re-run step 3 (`DATABASE_URL='<prod>' npm run db:seed`).
- Data © OpenStreetMap contributors, ODbL 1.0.

## 5. Redeploy?

**No.** `/api/cities` and `/api/vendors` both declare `export const dynamic = "force-dynamic"`
(`src/app/api/cities/route.ts`, `src/app/api/vendors/route.ts`) and query Neon on every request. Neither
route uses caching (`revalidate`, `unstable_cache`, `fetch` caching). New data is visible immediately.
The only cache header the app sets is `Cache-Control: no-cache` on `/sw.js`. If a browser still shows old
results, hard-reload it.

## 6. "After" check (expected to PASS)

```bash
npm run verify:prod
```

Expected: `PASS cities`, `PASS coordinates`, `PASS nearby`, `All 3 checks passed.`, exit code 0.

Manual equivalents (the acceptance point is Boston City Hall, `42.3603,-71.0580`, radius 10 km, which is the
same query `verify:prod` uses):

```bash
curl -s https://snap-eats-iota.vercel.app/api/cities
# → {"cities":[...]} with more than one MA city (not just "Boston")

curl -s 'https://snap-eats-iota.vercel.app/api/vendors?lat=42.3603&lng=-71.0580&radiusKm=10'
# → {"vendors":[...]} non-empty; each vendor has a numeric distance_km, in ascending order
```

With `jq` installed:

```bash
curl -s https://snap-eats-iota.vercel.app/api/cities | jq '.cities | length'           # > 1
curl -s 'https://snap-eats-iota.vercel.app/api/vendors?lat=42.3603&lng=-71.0580&radiusKm=10' \
  | jq '[.vendors[].distance_km | tonumber]'                                            # non-empty, ascending
```

## 7. Manual UI acceptance (https://snap-eats-iota.vercel.app)

Use browser devtools → Sensors → Location override = `42.3603, -71.0580` (Boston City Hall).

- [ ] **Use my location** at Boston City Hall lists at least one vendor, sorted nearest first, with distance shown in km.
- [ ] The **City** dropdown has more than one MA city (not just Boston).
- [ ] **Clear location** restores the full (unfiltered) vendor list.
- [ ] While locating, the button reads **"Locating…"** and is disabled.
- [ ] **Permission denied** (block location for the site) shows an inline message, and the page still works with a city filter.
- [ ] **Geolocation unsupported** (for example an insecure http origin or a browser without `navigator.geolocation`) shows an inline message.

## Troubleshooting

**`nearby` still fails or "near me" is empty**
- Confirm coordinates landed: `SELECT count(*) FROM vendors WHERE lat IS NOT NULL;` (Neon SQL editor or
  `psql "$DATABASE_URL"`). It should be at least 28 with the current cache. If it is 0:
  - Check `SELECT name FROM schema_migrations ORDER BY name;`, which should list `0001…`, `0002…` and `0003…`.
  - The seed may have run against a different DB or branch than Vercel uses. Compare the host in your
    `DATABASE_URL` with Vercel's Production `DATABASE_URL`.
- Check `SELECT geocode_status, count(*) FROM vendors GROUP BY 1;`, which shows how many are `ok` / `failed` / `no_address`.

**`cities` still returns only Boston**
- Was `0002_statewide_ma.sql` applied? (`SELECT name FROM schema_migrations;`) Without it, the old
  `vendors_city_is_boston` constraint makes non-Boston inserts fail, and `db:seed` exits with a constraint error.
- Did the seed run against the right DB (see above)? Check `SELECT DISTINCT city FROM vendors ORDER BY 1;`.
- Vendors whose incentives are all `ended` are hidden from `/api/cities`.

**`db:migrate` fails**
- Read the error. The failing file is rolled back and not recorded, so fix the cause and re-run.
  Earlier files that succeeded stay applied.

**`verify:prod` fails with `request to … failed`**
- This is a network or HTTP error, not a data problem. Check that the URL is correct and the deployment is up. Each request times out after 20 s.

### Rollback

If something goes wrong, restore from the Neon branch made in step 0: in the Neon console, use
**Restore** on the production branch from `pre-way-188` (or the timestamp before the change), or point
Vercel's `DATABASE_URL` at the backup branch's connection string. Delete the backup branch once prod is verified.
