import type { Db } from "../../src/lib/db";
import { PROGRAMS, VENDORS } from "./data";

/** Idempotent seed: upserts programs by code, vendors by (name, address), incentives by PK. */
export async function seed(db: Db): Promise<void> {
  for (const p of PROGRAMS) {
    await db.query(
      `INSERT INTO incentive_programs (code, name, description, benefit_text, funding_source)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description,
         benefit_text=EXCLUDED.benefit_text, funding_source=EXCLUDED.funding_source`,
      [p.code, p.name, p.description, p.benefit_text, p.funding_source],
    );
  }
  const seededIds: number[] = [];
  for (const v of VENDORS) {
    const rows = await db.query(
      `INSERT INTO vendors (name, city, vendor_type, address, neighborhood, hours, lat, lng, accepts_snap, source, source_url,
         geocode_source, geocoded_at, geocode_status)
       VALUES ($1,$2,$3::vendor_type,$4,$5,$6,$7,$8,TRUE,$9,$10,$11,$12::date,$13)
       ON CONFLICT (name, COALESCE(address, '')) DO UPDATE SET
         city=EXCLUDED.city, vendor_type=EXCLUDED.vendor_type, neighborhood=EXCLUDED.neighborhood, hours=EXCLUDED.hours,
         lat=EXCLUDED.lat, lng=EXCLUDED.lng, source=EXCLUDED.source, source_url=EXCLUDED.source_url,
         geocode_source=EXCLUDED.geocode_source, geocoded_at=EXCLUDED.geocoded_at, geocode_status=EXCLUDED.geocode_status
       RETURNING id`,
      [
        v.name, v.city, v.vendor_type, v.address, v.neighborhood, v.hours, v.lat, v.lng, v.source, v.source_url,
        v.geocode_source, v.geocoded_at, v.geocode_status,
      ],
    );
    seededIds.push(Number(rows[0].id));
    await db.query(
      `INSERT INTO vendor_incentives (vendor_id, program_id, status, status_note, last_verified_at, source_url)
       VALUES ($1, (SELECT id FROM incentive_programs WHERE code=$2), $3::incentive_status, $4, $5, $6)
       ON CONFLICT (vendor_id, program_id) DO UPDATE SET status=EXCLUDED.status,
         status_note=EXCLUDED.status_note, last_verified_at=EXCLUDED.last_verified_at, source_url=EXCLUDED.source_url`,
      [rows[0].id, v.program, v.status, v.status_note, v.last_verified_at, v.source_url],
    );
  }

  // Stale rows: seeded HIP/DUFB incentives whose vendor is no longer in the seed are marked ended, not deleted.
  await db.query(
    `UPDATE vendor_incentives vi SET status='ended'::incentive_status,
       status_note='No longer on the current official participant list (removed from seed).'
     FROM vendors v, incentive_programs p
     WHERE v.id=vi.vendor_id AND p.id=vi.program_id AND p.code IN ('HIP','DUFB')
       AND v.source <> 'test' AND v.source <> 'USDA SNAP Retailer Locator'
       AND vi.status <> 'ended' AND NOT (v.id = ANY($1::int[]))`,
    [seededIds],
  );
}
