import { PGlite } from "@electric-sql/pglite";
import type { Db } from "./db";
import { applyMigrations } from "./migrate";

export async function makeTestDb(): Promise<{ db: Db; pg: PGlite }> {
  const pg = new PGlite();
  const db: Db = { query: async (text, params = []) => (await pg.query(text, params)).rows as Record<string, unknown>[] };
  await applyMigrations(db, (sql) => pg.exec(sql));
  return { db, pg };
}

/** Test-only HIP fixtures (one per HIP vendor type). Not real data. */
export async function insertHipFixtures(db: Db): Promise<void> {
  await db.query(
    `INSERT INTO incentive_programs (code, name, description, benefit_text, funding_source)
     VALUES ('HIP','HIP','d','$40–$80 per month','DTA') ON CONFLICT (code) DO NOTHING`,
  );
  const types = ["farmers_market", "farm_stand", "mobile_market", "csa"];
  for (const t of types) {
    const [{ id }] = await db.query(
      "INSERT INTO vendors (name, vendor_type, address, source) VALUES ($1, $2::vendor_type, 'x', 'test') RETURNING id",
      [`Fixture ${t}`, t],
    );
    await db.query(
      `INSERT INTO vendor_incentives (vendor_id, program_id, status, last_verified_at)
       VALUES ($1, (SELECT id FROM incentive_programs WHERE code='HIP'), 'active', now())`,
      [id],
    );
  }
}
