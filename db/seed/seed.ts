import type { Db } from "../../src/lib/db";
import { PROGRAMS, SEED_VERIFIED_AT, VENDORS } from "./data";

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
  for (const v of VENDORS) {
    const rows = await db.query(
      `INSERT INTO vendors (name, vendor_type, address, neighborhood, hours, lat, lng, accepts_snap, source, source_url)
       VALUES ($1,$2::vendor_type,$3,$4,$5,$6,$7,TRUE,$8,$9)
       ON CONFLICT (name, COALESCE(address, '')) DO UPDATE SET
         vendor_type=EXCLUDED.vendor_type, neighborhood=EXCLUDED.neighborhood, hours=EXCLUDED.hours,
         lat=EXCLUDED.lat, lng=EXCLUDED.lng, source=EXCLUDED.source, source_url=EXCLUDED.source_url
       RETURNING id`,
      [v.name, v.vendor_type, v.address, v.neighborhood, v.hours, v.lat, v.lng, v.source, v.source_url],
    );
    await db.query(
      `INSERT INTO vendor_incentives (vendor_id, program_id, status, status_note, last_verified_at, source_url)
       VALUES ($1, (SELECT id FROM incentive_programs WHERE code=$2), $3::incentive_status, $4, $5, $6)
       ON CONFLICT (vendor_id, program_id) DO UPDATE SET status=EXCLUDED.status,
         status_note=EXCLUDED.status_note, last_verified_at=EXCLUDED.last_verified_at, source_url=EXCLUDED.source_url`,
      [rows[0].id, v.program, v.status, v.status_note, SEED_VERIFIED_AT, v.source_url],
    );
  }
}
