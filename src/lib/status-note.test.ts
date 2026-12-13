import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeTestDb } from "./test-db";
import { MIGRATIONS_DIR } from "./migrate";
import { seed } from "../../db/seed/seed";

describe("WAY-190 status_note copy", () => {
  it("seeded vendor_incentives contain no 'Seed entry' notes", async () => {
    const { db } = await makeTestDb();
    await seed(db);
    const rows = await db.query("SELECT count(*)::int AS n FROM vendor_incentives WHERE status_note ILIKE 'seed entry%'");
    expect(rows[0].n).toBe(0);
  }, 60_000);

  it("migration 0004 rewrites legacy 'Seed entry' notes", async () => {
    const { db, pg } = await makeTestDb();
    await seed(db);
    const [row] = await db.query("SELECT vendor_id, program_id FROM vendor_incentives LIMIT 1");
    await db.query("UPDATE vendor_incentives SET status_note = 'Seed entry — legacy' WHERE vendor_id = $1 AND program_id = $2", [
      row.vendor_id,
      row.program_id,
    ]);
    await pg.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, "0004_hip_status_note_copy.sql"), "utf8"));
    const rows = await db.query("SELECT count(*)::int AS n FROM vendor_incentives WHERE status_note LIKE 'Seed entry%'");
    expect(rows[0].n).toBe(0);
  }, 60_000);
});
