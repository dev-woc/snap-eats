import { describe, expect, it, beforeAll } from "vitest";
import type { Db } from "./db";
import { parseVendorFilters } from "./filters";
import { listVendors } from "./queries";
import { makeTestDb } from "./test-db";
import { seed } from "../../db/seed/seed";
import { acceptResult, buildQuery } from "../../scripts/geocode-lib";

let db: Db;
beforeAll(async () => {
  ({ db } = await makeTestDb());
  await seed(db);
});

const parse = (qs: string) => {
  const r = parseVendorFilters(new URLSearchParams(qs));
  if (!r.ok) throw new Error(r.error);
  return r.filters;
};

describe("seeded geocodes", () => {
  it("has at least 9 geocoded vendors, each with a source and date", async () => {
    const rows = await db.query("SELECT geocode_source, geocoded_at FROM vendors WHERE lat IS NOT NULL AND lng IS NOT NULL");
    expect(rows.length).toBeGreaterThanOrEqual(9);
    for (const r of rows) {
      expect(r.geocode_source).toBe("Nominatim / OpenStreetMap");
      expect(r.geocoded_at).not.toBeNull();
    }
  });

  it("flags every vendor without coordinates", async () => {
    const rows = await db.query(
      "SELECT name FROM vendors WHERE lat IS NULL AND (geocode_status IS NULL OR geocode_status NOT IN ('failed','no_address'))",
    );
    expect(rows).toEqual([]);
  });

  it("does not place any vendor at the Roslindale street-level mismatch", async () => {
    const rows = await db.query(
      "SELECT name FROM vendors WHERE abs(lat - 42.2862714) < 0.00001 AND abs(lng + 71.1283298) < 0.00001",
    );
    expect(rows).toEqual([]);
  });

  it("near-me returns distance-sorted results around Fields Corner", async () => {
    const rows = await listVendors(db, parse("lat=42.2988&lng=-71.0607&radiusKm=2"));
    expect(rows.length).toBeGreaterThanOrEqual(1);
    expect(rows.map((r) => r.name)).toContain("Fields Corner Farmstand");
    const d = rows.map((r) => Number(r.distance_km));
    for (const x of d) expect(Number.isFinite(x)).toBe(true);
    expect([...d].sort((a, b) => a - b)).toEqual(d);
  });

  it("returns no Boston vendors near Holyoke", async () => {
    const rows = await listVendors(db, parse("lat=42.204&lng=-72.616&radiusKm=5"));
    expect(rows.filter((r) => r.city === "Boston")).toEqual([]);
  });
});

describe("acceptResult", () => {
  const spec = { street: "2300 Washington Street", city: "Boston" };
  const hit = (display_name: string, lat = "42.33", lon = "-71.08") => [{ lat, lon, display_name }];

  it("rejects an empty array", () => {
    expect(acceptResult([], spec).ok).toBe(false);
  });
  it("rejects a point outside Massachusetts", () => {
    expect(acceptResult(hit("2300 Washington Street, Albany", "42.65", "-73.75"), spec).ok).toBe(false);
  });
  it("rejects a street-level result without the house number", () => {
    const r = acceptResult(hit("Washington Street, Roslindale, Boston", "42.2862714", "-71.1283298"), spec);
    expect(r.ok).toBe(false);
  });
  it("accepts a result containing the house number", () => {
    expect(acceptResult(hit("2300, Washington Street, Roxbury, Boston"), spec).ok).toBe(true);
  });
  it("buildQuery uses structured fields, or q for free text", () => {
    expect(buildQuery(spec)).toContain("street=2300+Washington+Street");
    expect(buildQuery({ q: "Boston Fish Pier, Boston", city: "Boston" })).toContain("q=Boston+Fish+Pier");
  });
});
