import type { Db } from "./db";
import type { VendorFilters } from "./filters";
import type { Vendor } from "./types";

const EARTH_RADIUS_KM = 6371;

const SELECT_VENDOR = `
SELECT v.id, v.name, v.vendor_type, v.address, v.city, v.neighborhood, v.lat, v.lng,
       v.hours, v.accepts_snap, v.source, v.source_url,
       __DIST__ AS distance_km,
       COALESCE((
         SELECT json_agg(json_build_object(
                  'code', p.code, 'name', p.name, 'description', p.description,
                  'benefit_text', p.benefit_text, 'funding_source', p.funding_source,
                  'status', vi.status, 'status_note', vi.status_note,
                  'last_verified_at', vi.last_verified_at, 'source_url', vi.source_url)
                ORDER BY p.code)
         FROM vendor_incentives vi JOIN incentive_programs p ON p.id = vi.program_id
         WHERE vi.vendor_id = v.id
       ), '[]'::json) AS incentives
FROM vendors v`;

/** Haversine great-circle distance in km. $1 = lat, $2 = lng. */
const HAVERSINE = `(${2 * EARTH_RADIUS_KM} * asin(sqrt(least(1.0,
  power(sin(radians(v.lat - $1) / 2), 2) +
  cos(radians($1)) * cos(radians(v.lat)) * power(sin(radians(v.lng - $2) / 2), 2)))))`;

/** Build the parameterised SQL for a vendor search. Pure; exported for tests. */
export function buildVendorQuery(f: VendorFilters): { text: string; params: unknown[] } {
  const params: unknown[] = [];
  const where: string[] = [
    "v.state = 'MA'",
    // Hide vendors whose incentives are all ended: a historical ended row would
    // otherwise duplicate the live row for the same store. No incentives => still listed.
    "(NOT EXISTS (SELECT 1 FROM vendor_incentives e WHERE e.vendor_id = v.id) OR EXISTS (SELECT 1 FROM vendor_incentives e WHERE e.vendor_id = v.id AND e.status <> 'ended'))",
  ];
  const nearby = f.lat !== undefined && f.lng !== undefined;

  if (nearby) params.push(f.lat, f.lng);
  const dist = nearby ? HAVERSINE : "NULL::double precision";

  if (f.program === "none") {
    where.push("NOT EXISTS (SELECT 1 FROM vendor_incentives x WHERE x.vendor_id = v.id)");
  } else if (f.program) {
    params.push(f.program);
    where.push(
      `EXISTS (SELECT 1 FROM vendor_incentives x JOIN incentive_programs xp ON xp.id = x.program_id
               WHERE x.vendor_id = v.id AND xp.code = $${params.length})`,
    );
  }
  if (f.city) {
    params.push(f.city);
    where.push(`lower(v.city) = lower($${params.length})`);
  }
  if (f.vendorType) {
    params.push(f.vendorType);
    where.push(`v.vendor_type = $${params.length}::vendor_type`);
  }
  if (f.acceptsSnap !== undefined) {
    params.push(f.acceptsSnap);
    where.push(`v.accepts_snap = $${params.length}`);
  }
  if (nearby) {
    params.push(f.radiusKm ?? 5);
    where.push("v.lat IS NOT NULL AND v.lng IS NOT NULL");
    where.push(`${HAVERSINE} <= $${params.length}`);
  }
  params.push(f.limit);

  const order = nearby ? "distance_km ASC, v.name" : "v.name";
  const text = `${SELECT_VENDOR.replace("__DIST__", dist)}
WHERE ${where.join("\n  AND ")}
ORDER BY ${order}
LIMIT $${params.length}`;
  return { text, params };
}

export async function listVendors(db: Db, filters: VendorFilters): Promise<Vendor[]> {
  const { text, params } = buildVendorQuery(filters);
  return (await db.query(text, params)) as unknown as Vendor[];
}

// Deliberately unfiltered by incentive status: direct id lookup must still resolve
// ended vendors for historical and audit purposes.
export async function getVendor(db: Db, id: number): Promise<Vendor | null> {
  const text = `${SELECT_VENDOR.replace("__DIST__", "NULL::double precision")} WHERE v.id = $1 AND v.state = 'MA'`;
  const rows = (await db.query(text, [id])) as unknown as Vendor[];
  return rows[0] ?? null;
}

/** Distinct cities of listed MA vendors (same visibility rule as the listing). */
export async function listCities(db: Db): Promise<string[]> {
  const rows = await db.query(
    `SELECT DISTINCT v.city FROM vendors v
     WHERE v.state = 'MA'
       AND (NOT EXISTS (SELECT 1 FROM vendor_incentives e WHERE e.vendor_id = v.id)
            OR EXISTS (SELECT 1 FROM vendor_incentives e WHERE e.vendor_id = v.id AND e.status <> 'ended'))
     ORDER BY v.city`,
  );
  return rows.map((r) => String(r.city));
}
