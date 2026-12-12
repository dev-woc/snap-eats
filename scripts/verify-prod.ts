/**
 * WAY-188: read-only smoke check of a deployed SNAP Eats instance.
 *
 *   npm run verify:prod                      # https://snap-eats-iota.vercel.app
 *   npm run verify:prod -- https://example   # custom base URL
 *   VERIFY_BASE_URL=https://example npm run verify:prod
 *
 * Exits 1 if any check fails or any request errors. See docs/ops-prod-data.md.
 */
import { checkCities, checkCoordinates, checkNearby, type CheckResult } from "./verify-prod-lib";

const DEFAULT_BASE_URL = "https://snap-eats-iota.vercel.app";
// Boston City Hall.
const NEARBY_QUERY = "lat=42.3603&lng=-71.0580&radiusKm=10";
const TIMEOUT_MS = 20_000;

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "snap-eats-verify-prod" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  return res.json();
}

async function run(name: string, url: string, check: (body: unknown) => CheckResult): Promise<CheckResult> {
  try {
    return check(await fetchJson(url));
  } catch (e) {
    return { name, ok: false, detail: `request to ${url} failed: ${e instanceof Error ? e.message : String(e)}` };
  }
}

async function main(): Promise<number> {
  const raw = process.argv[2] || process.env.VERIFY_BASE_URL || DEFAULT_BASE_URL;
  const base = raw.replace(/\/+$/, "");
  console.log(`Verifying ${base}`);

  const results = await Promise.all([
    run("cities", `${base}/api/cities`, checkCities),
    run("coordinates", `${base}/api/vendors`, checkCoordinates),
    run("nearby", `${base}/api/vendors?${NEARBY_QUERY}`, checkNearby),
  ]);

  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"} ${r.name}: ${r.detail}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(failed ? `${failed} of ${results.length} checks failed.` : `All ${results.length} checks passed.`);
  return failed ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
