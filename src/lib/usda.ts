import type { Db } from "./db";

export interface UsdaRow {
  name: string;
  address: string | null;
  city: string;
  state: string;
  lat: number | null;
  lng: number | null;
}

/** Minimal CSV parser (quotes, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}

const pick = (h: string[], ...names: string[]) =>
  h.findIndex((x) => names.includes(x.trim().toLowerCase().replace(/[\s_]+/g, "")));

/** Map a USDA SNAP Retailer Locator CSV export to rows; header names are matched leniently. */
export function parseUsdaCsv(text: string): UsdaRow[] {
  const [header, ...rest] = parseCsv(text);
  if (!header) return [];
  const iName = pick(header, "storename", "name");
  const iAddr = pick(header, "streetnumber", "address", "address1");
  const iAddr2 = pick(header, "streetname");
  const iCity = pick(header, "city");
  const iState = pick(header, "state");
  const iLat = pick(header, "latitude", "lat");
  const iLng = pick(header, "longitude", "lng", "lon");
  if (iName < 0 || iCity < 0 || iState < 0) throw new Error("CSV is missing store name / city / state columns");
  const num = (v: string | undefined) => (v && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
  return rest.map((r) => ({
    name: (r[iName] ?? "").trim(),
    address:
      [iAddr >= 0 ? r[iAddr] : "", iAddr2 >= 0 ? r[iAddr2] : ""].map((s) => (s ?? "").trim()).filter(Boolean).join(" ") ||
      null,
    city: (r[iCity] ?? "").trim(),
    state: (r[iState] ?? "").trim(),
    lat: iLat >= 0 ? num(r[iLat]) : null,
    lng: iLng >= 0 ? num(r[iLng]) : null,
  }));
}

/**
 * Insert Boston, MA SNAP retailers (accepts_snap=true, no incentive rows). Idempotent on (name, address).
 * Rows outside Boston/MA are skipped; out-of-range coordinates are stored as NULL rather than violating the CHECKs.
 */
export async function importUsda(db: Db, rows: UsdaRow[]): Promise<{ inserted: number; skipped: number }> {
  let inserted = 0;
  let skipped = 0;
  for (const r of rows) {
    if (!r.name || r.city.toLowerCase() !== "boston" || r.state.toUpperCase() !== "MA") {
      skipped++;
      continue;
    }
    const geoOk = r.lat !== null && r.lng !== null && r.lat >= 42.0 && r.lat <= 42.7 && r.lng >= -71.5 && r.lng <= -70.7;
    const res = await db.query(
      `INSERT INTO vendors (name, vendor_type, address, lat, lng, accepts_snap, source, source_url)
       VALUES ($1, 'grocery_store', $2, $3, $4, TRUE, 'USDA SNAP Retailer Locator',
               'https://www.fns.usda.gov/snap/retailer-locator')
       ON CONFLICT (name, COALESCE(address, '')) DO NOTHING
       RETURNING id`,
      [r.name, r.address, geoOk ? r.lat : null, geoOk ? r.lng : null],
    );
    if (res.length) inserted++;
    else skipped++;
  }
  return { inserted, skipped };
}
