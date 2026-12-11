import { describe, expect, it, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import type { Db } from "./db";
import { parseVendorFilters } from "./filters";
import { buildVendorQuery, listCities, listVendors } from "./queries";
import { applyMigrations } from "./migrate";
import { makeTestDb } from "./test-db";
import { seed } from "../../db/seed/seed";
import maSource from "../../db/seed/sources/ma-hip-vendors.json";

let db: Db;
let pg: PGlite;
beforeAll(async () => {
  ({ db, pg } = await makeTestDb());
  await seed(db);
});

const parse = (qs: string) => {
  const r = parseVendorFilters(new URLSearchParams(qs));
  if (!r.ok) throw new Error(r.error);
  return { ...r.filters, limit: 200 };
};

describe("statewide schema constraints", () => {
  it("accepts MA cities; rejects NY, empty city and out-of-range lat", async () => {
    await pg.query("INSERT INTO vendors (name, vendor_type, city, source) VALUES ('W1','csa','Worcester','t')");
    await pg.query("INSERT INTO vendors (name, vendor_type, city, source) VALUES ('H1','csa','Holyoke','t')");
    await expect(
      pg.query("INSERT INTO vendors (name, vendor_type, state, source) VALUES ('N1','csa','NY','t')"),
    ).rejects.toThrow();
    await expect(
      pg.query("INSERT INTO vendors (name, vendor_type, city, source) VALUES ('E1','csa','','t')"),
    ).rejects.toThrow();
    await expect(
      pg.query("INSERT INTO vendors (name, vendor_type, lat, source) VALUES ('L1','csa',10,'t')"),
    ).rejects.toThrow();
  });
});

describe("statewide seed", () => {
  it("has HIP vendors in >=3 non-Boston cities, all cited, and every source row is in the DB", async () => {
    const rows = await db.query(
      `SELECT DISTINCT v.city FROM vendors v JOIN vendor_incentives vi ON vi.vendor_id=v.id
       JOIN incentive_programs p ON p.id=vi.program_id
       WHERE p.code='HIP' AND v.city <> 'Boston' AND vi.source_url IS NOT NULL AND vi.source_url <> ''`,
    );
    expect(rows.length).toBeGreaterThanOrEqual(3);
    for (const r of maSource.vendors) {
      const found = await db.query("SELECT 1 FROM vendors WHERE name=$1 AND city=$2", [r.name, r.city]);
      expect(found.length).toBe(1);
    }
  });
  it("seeding twice keeps row counts", async () => {
    const count = async () =>
      JSON.stringify(
        await db.query(
          "SELECT (SELECT count(*) FROM vendors) v, (SELECT count(*) FROM vendor_incentives) i",
        ),
      );
    const before = await count();
    await seed(db);
    expect(await applyMigrations(db, (s) => pg.exec(s))).toEqual([]);
    expect(await count()).toBe(before);
  });
});

describe("city filter", () => {
  it("no filter returns Boston and non-Boston vendors", async () => {
    const rows = await listVendors(db, parse(""));
    const cities = new Set(rows.map((r) => r.city));
    expect(cities.has("Boston")).toBe(true);
    expect([...cities].some((c) => c !== "Boston")).toBe(true);
  });
  it("city=Holyoke returns only Holyoke; city=boston only Boston", async () => {
    const h = await listVendors(db, parse("city=Holyoke"));
    expect(h.length).toBeGreaterThan(0);
    expect(h.every((r) => r.city === "Holyoke")).toBe(true);
    const b = await listVendors(db, parse("city=boston"));
    expect(b.length).toBeGreaterThan(0);
    expect(b.every((r) => r.city === "Boston")).toBe(true);
  });
  it("empty/all city is unset; over-long city is rejected", () => {
    expect(parse("city=").city).toBeUndefined();
    expect(parse("city=all").city).toBeUndefined();
    expect(parseVendorFilters(new URLSearchParams(`city=${"x".repeat(101)}`)).ok).toBe(false);
  });
  it("keeps city as a bound parameter, never in the SQL text", () => {
    const { text, params } = buildVendorQuery(parse("city=Holyoke"));
    expect(params).toContain("Holyoke");
    expect(text).not.toContain("Holyoke");
  });
});

describe("listCities", () => {
  it("includes Boston and Holyoke", async () => {
    const cities = await listCities(db);
    expect(cities).toContain("Boston");
    expect(cities).toContain("Holyoke");
  });
});
