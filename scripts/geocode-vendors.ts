/**
 * One-time manual tool (WAY-71): geocode seed vendors via Nominatim and write
 * db/seed/sources/geocodes.json. NOT called by the app, the seed or the tests.
 * Usage: npm run geocode:vendors
 *
 * Nominatim usage policy: max 1 req/s, identifying User-Agent, results cached (geocodes.json),
 * attribution "© OpenStreetMap contributors". https://operations.osmfoundation.org/policies/nominatim/
 */
import fs from "node:fs";
import path from "node:path";
import { acceptResult, buildQuery, type QuerySpec } from "./geocode-lib";

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "snap-eats-seed-geocoder/1.0 (one-time seed backfill)";
const MIN_DELAY_MS = 1100; // policy: absolute max 1 request/second
const RETRY_DELAY_MS = 5000;

const SOURCES_DIR = path.resolve(process.cwd(), "db/seed/sources");

/** Descriptive addresses with no usable house number, keyed by vendor name. */
const OVERRIDES: Record<string, Partial<QuerySpec>> = {
  "Copley Square Farmers Market": { street: "230 Dartmouth Street" },
  "Roslindale Farmers Market": { street: "4225 Washington Street" },
  "Worcester Street Farmer/Flea Market": { street: "725 Tremont Street" },
  "Fish & Farm": { q: "Boston Fish Pier, Boston" },
  "Chinatown Farmers Market": { q: "Chin Park, Boston" },
  "Charlestown Farmers Market": { q: "Thompson Square, Charlestown, Boston" },
};

interface Row {
  name: string;
  address: string | null;
  city?: string;
}

function loadRows(): Row[] {
  const read = (f: string) => JSON.parse(fs.readFileSync(path.join(SOURCES_DIR, f), "utf8"));
  const hip = read("boston-hip-vendors.json").vendors as Row[];
  const ma = read("ma-hip-vendors.json").vendors as Row[];
  const dufb = read("boston-dufb-stores.json").stores as Row[];
  return [...hip.map((r) => ({ ...r, city: "Boston" })), ...ma, ...dufb.map((r) => ({ ...r, city: "Boston" }))];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let lastRequest = 0;

async function fetchJson(query: string): Promise<unknown> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const wait = lastRequest + MIN_DELAY_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    const res = await fetch(`${ENDPOINT}?${query}`, { headers: { "User-Agent": USER_AGENT } });
    if (res.status === 429 || res.status === 503) {
      if (attempt === 0) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }
      throw new Error(`HTTP ${res.status} after retry`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  throw new Error("unreachable");
}

async function main() {
  const entries: Record<string, unknown>[] = [];
  const problems: string[] = [];
  const empty = { lat: null, lng: null, osm_type: null, osm_id: null, display_name: null };
  for (const row of loadRows()) {
    if (!row.address) {
      entries.push({ name: row.name, address: null, query: null, status: "no_address", ...empty, reason: "no street address in source data" });
      problems.push(`${row.name}: no_address`);
      continue;
    }
    const street = row.address.replace(/\s*\(.*\)\s*$/, "");
    const spec: QuerySpec = { street, city: row.city ?? "Boston", ...OVERRIDES[row.name] };
    const query = buildQuery(spec);
    try {
      const acc = acceptResult(await fetchJson(query), spec);
      if (acc.ok) {
        entries.push({
          name: row.name, address: row.address, query, status: "ok",
          lat: acc.lat, lng: acc.lng, osm_type: acc.osm_type, osm_id: acc.osm_id, display_name: acc.display_name,
        });
        console.log(`ok     ${row.name}: ${acc.lat}, ${acc.lng}`);
      } else {
        entries.push({ name: row.name, address: row.address, query, status: "failed", ...empty, reason: acc.reason });
        problems.push(`${row.name}: failed — ${acc.reason}`);
      }
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      entries.push({ name: row.name, address: row.address, query, status: "failed", ...empty, reason });
      problems.push(`${row.name}: failed — ${reason}`);
    }
  }
  const out = {
    source: "Nominatim / OpenStreetMap",
    source_url: "https://nominatim.openstreetmap.org",
    licence: "Data © OpenStreetMap contributors, ODbL 1.0",
    geocoded_at: new Date().toISOString().slice(0, 10),
    entries,
  };
  fs.writeFileSync(path.join(SOURCES_DIR, "geocodes.json"), JSON.stringify(out, null, 2) + "\n");
  for (const p of problems) console.error(p);
  console.log(`Wrote geocodes.json: ${entries.length} entries, ${problems.length} not ok.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
