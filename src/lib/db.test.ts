import { describe, expect, it, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import type { Db } from "./db";
import { parseVendorFilters } from "./filters";
import { buildVendorQuery, getVendor, listVendors } from "./queries";
import { applyMigrations } from "./migrate";
import { normalizeEmail, createAccount } from "./account";
import { importUsda, parseUsdaCsv } from "./usda";
import { insertHipFixtures, makeTestDb } from "./test-db";
import { seed } from "../../db/seed/seed";
import { VENDORS } from "../../db/seed/data";
import hipSource from "../../db/seed/sources/boston-hip-vendors.json";
import dufbSource from "../../db/seed/sources/boston-dufb-stores.json";

let db: Db;
let pg: PGlite;
beforeAll(async () => {
  ({ db, pg } = await makeTestDb());
  await seed(db);
  await insertHipFixtures(db);
});

const parse = (qs: string) => {
  const r = parseVendorFilters(new URLSearchParams(qs));
  if (!r.ok) throw new Error(r.error);
  return r.filters;
};

describe("filters + buildVendorQuery", () => {
  it("always restricts to Boston and parameterises", () => {
    const { text, params } = buildVendorQuery(parse("program=HIP&vendorType=farmers_market&acceptsSnap=true"));
    expect(text).toContain("v.city = 'Boston'");
    expect(params).toEqual(["HIP", "farmers_market", true, 100]);
  });
  it("adds distance filter with lat/lng", () => {
    const { params } = buildVendorQuery(parse("lat=42.35&lng=-71.06&radiusKm=3"));
    expect(params.slice(0, 2)).toEqual([42.35, -71.06]);
    expect(params).toContain(3);
  });
  it("rejects invalid params", () => {
    for (const qs of ["program=XYZ", "vendorType=bogus", "lat=1", "limit=0", "acceptsSnap=maybe", "lat=99&lng=0"]) {
      expect(parseVendorFilters(new URLSearchParams(qs)).ok).toBe(false);
    }
  });
  it("program=HIP & vendorType=farmers_market returns only matching", async () => {
    const rows = await listVendors(db, parse("program=HIP&vendorType=farmers_market"));
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.vendor_type).toBe("farmers_market");
      expect(r.incentives.map((i) => i.code)).toContain("HIP");
    }
  });
  it("program=none returns vendors without incentives", async () => {
    await db.query("INSERT INTO vendors (name, vendor_type, address, source) VALUES ('Plain','grocery_store','1 A St','test')");
    const rows = await listVendors(db, parse("program=none"));
    expect(rows.map((r) => r.name)).toContain("Plain");
    expect(rows.every((r) => r.incentives.length === 0)).toBe(true);
  });
});

describe("Boston-only constraints", () => {
  it("rejects non-Boston vendors", async () => {
    await expect(
      pg.query("INSERT INTO vendors (name, vendor_type, city, source) VALUES ('X','csa','Cambridge','t')"),
    ).rejects.toThrow();
    await expect(
      pg.query("INSERT INTO vendors (name, vendor_type, state, source) VALUES ('X2','csa','NY','t')"),
    ).rejects.toThrow();
    await expect(
      pg.query("INSERT INTO vendors (name, vendor_type, lat, source) VALUES ('X3','csa',10,'t')"),
    ).rejects.toThrow();
  });
  it("all stored vendors are Boston, MA", async () => {
    const rows = await db.query("SELECT count(*)::int AS n FROM vendors WHERE city <> 'Boston' OR state <> 'MA'");
    expect(rows[0].n).toBe(0);
  });
  it("seed data names only Boston vendors (none carry another city)", () => {
    expect(JSON.stringify(VENDORS)).not.toMatch(/Cambridge|Somerville|Quincy|Brookline|Detroit/);
  });
});

describe("HIP vendor types + DUFB suspended", () => {
  it("has one HIP vendor of each type", async () => {
    const rows = await listVendors(db, parse("program=HIP"));
    const types = new Set(rows.map((r) => r.vendor_type));
    for (const t of ["farmers_market", "farm_stand", "mobile_market", "csa"]) expect(types.has(t as never)).toBe(true);
  });
  it("seeds exactly the DUFB stores in the seed source, with the seeded status + note + verified date", async () => {
    const rows = await listVendors(db, parse("program=DUFB"));
    expect(rows.map((r) => r.name).sort()).toEqual(dufbSource.stores.map((x) => x.name).sort());
    for (const r of rows) {
      const full = await getVendor(db, r.id);
      const i = full!.incentives.find((x) => x.code === "DUFB")!;
      expect(i.status).toBe(dufbSource.status);
      expect(i.status_note).toBeTruthy();
      expect(i.last_verified_at).toBeTruthy();
    }
    const bad = await db.query(
      "SELECT count(*)::int n FROM vendor_incentives vi JOIN incentive_programs p ON p.id=vi.program_id WHERE p.code='DUFB' AND (vi.status::text <> $1 OR vi.status_note IS NULL OR vi.status_note = '')",
      [dufbSource.status],
    );
    expect(bad[0].n).toBe(0);
  });
  for (const t of ["mobile_market", "csa"] as const) {
    const seeded = VENDORS.filter((v) => v.program === "HIP" && v.vendor_type === t);
    it(`seeded ${t} rows (if any) are non-test HIP rows returned by listVendors`, async () => {
      const db_rows = await db.query(
        "SELECT count(*)::int n FROM vendors v JOIN vendor_incentives vi ON vi.vendor_id=v.id JOIN incentive_programs p ON p.id=vi.program_id WHERE p.code='HIP' AND v.vendor_type=$1::vendor_type AND v.source <> 'test'",
        [t],
      );
      expect(db_rows[0].n).toBe(seeded.length);
      const listed = await listVendors(db, parse(`program=HIP&vendorType=${t}`));
      expect(listed.length).toBeGreaterThanOrEqual(seeded.length);
      for (const v of seeded) expect(listed.map((r) => r.name)).toContain(v.name);
    });
  }
  it("getVendor returns null for unknown id", async () => {
    expect(await getVendor(db, 999999)).toBeNull();
  });
});

describe("seeded HIP vendors", () => {
  it("are all active, cited, and carry the $40–$80 benefit text", async () => {
    const rows = await db.query(
      `SELECT vi.status, vi.source_url, p.benefit_text FROM vendor_incentives vi
       JOIN incentive_programs p ON p.id=vi.program_id JOIN vendors v ON v.id=vi.vendor_id
       WHERE p.code='HIP' AND v.source <> 'test'`,
    );
    expect(rows.length).toBe(hipSource.vendors.length);
    for (const r of rows) {
      expect(r.status).toBe("active");
      expect(r.source_url).toBeTruthy();
      expect(String(r.benefit_text)).toContain("$40–$80");
    }
  });
  it("programs are exactly HIP and DUFB; DUFB row count matches the seed source", async () => {
    const codes = await db.query("SELECT code FROM incentive_programs ORDER BY code");
    expect(codes.map((c) => c.code)).toEqual(["DUFB", "HIP"]);
    const n = await db.query(
      "SELECT count(*)::int n FROM vendor_incentives vi JOIN incentive_programs p ON p.id=vi.program_id WHERE p.code='DUFB'",
    );
    expect(n[0].n).toBe(dufbSource.stores.length);
  });
});

describe("seed citations and schema hygiene", () => {
  it("every seeded row has a source_url and a valid last_verified_at", async () => {
    expect(VENDORS.length).toBeGreaterThan(0);
    for (const v of VENDORS) {
      expect(v.source_url).toBeTruthy();
      expect(Number.isNaN(Date.parse(v.last_verified_at))).toBe(false);
      expect(Date.parse(v.last_verified_at)).toBeGreaterThanOrEqual(Date.parse("2026-12-10"));
    }
    const rows = await db.query(
      `SELECT count(*)::int n FROM vendor_incentives vi JOIN vendors v ON v.id=vi.vendor_id
       WHERE v.source <> 'test' AND (vi.source_url IS NULL OR vi.source_url = '' OR vi.last_verified_at IS NULL)`,
    );
    expect(rows[0].n).toBe(0);
  });
  it("has no ebt/pan/pin/case_number fields in seed data or schema", async () => {
    const bad = /ebt|pan|pin|case_number/i;
    for (const k of new Set(VENDORS.flatMap((v) => Object.keys(v)))) expect(k).not.toMatch(bad);
    const cols = await db.query(
      "SELECT column_name FROM information_schema.columns WHERE table_name IN ('vendors','vendor_incentives')",
    );
    for (const c of cols) expect(String(c.column_name)).not.toMatch(bad);
  });
  it("vendors dropped from the seed are marked ended, not deleted", async () => {
    await db.query(
      "INSERT INTO vendors (name, vendor_type, address, source) VALUES ('Gone Market','farmers_market','9 Z St','boston.gov / MA DTA HIP list')",
    );
    await db.query(
      `INSERT INTO vendor_incentives (vendor_id, program_id, status, last_verified_at, source_url)
       SELECT v.id, p.id, 'active', now(), 'https://example.org' FROM vendors v, incentive_programs p WHERE v.name='Gone Market' AND p.code='HIP'`,
    );
    await seed(db);
    const r = await db.query(
      "SELECT vi.status::text s, vi.status_note FROM vendor_incentives vi JOIN vendors v ON v.id=vi.vendor_id WHERE v.name='Gone Market'",
    );
    expect(r.length).toBe(1);
    expect(r[0].s).toBe("ended");
    expect(r[0].status_note).toBeTruthy();
  });
});

describe("seed + migrate idempotency", () => {
  it("running seed and migrate again keeps row counts", async () => {
    const count = async () =>
      JSON.stringify(
        await db.query(
          "SELECT (SELECT count(*) FROM vendors) v, (SELECT count(*) FROM incentive_programs) p, (SELECT count(*) FROM vendor_incentives) i",
        ),
      );
    const before = await count();
    await seed(db);
    expect(await applyMigrations(db, (s) => pg.exec(s))).toEqual([]);
    expect(await count()).toBe(before);
  });
});

describe("accounts", () => {
  it("validates and lowercases email", () => {
    expect(normalizeEmail("  Foo@Example.COM ")).toBe("foo@example.com");
    expect(normalizeEmail("nope")).toBeNull();
    expect(normalizeEmail(42)).toBeNull();
  });
  it("stores lowercased, rejects duplicates, users has only id/email/created_at", async () => {
    expect(await createAccount(db, normalizeEmail("A@B.co")!)).toBe("created");
    expect(await createAccount(db, "a@b.co")).toBe("duplicate");
    const cols = await db.query("SELECT column_name FROM information_schema.columns WHERE table_name='users' ORDER BY column_name");
    expect(cols.map((c) => c.column_name)).toEqual(["created_at", "email", "id"]);
  });
});

describe("USDA import", () => {
  it("imports only Boston rows, idempotently, no incentives", async () => {
    const csv = [
      "Store_Name,Address,City,State,Latitude,Longitude",
      '"Corner Mart",1 Main St,Boston,MA,42.35,-71.06',
      "Far Mart,2 Main St,Cambridge,MA,42.37,-71.1",
      "Bad Geo,3 Main St,Boston,MA,10,10",
    ].join("\n");
    const rows = parseUsdaCsv(csv);
    const first = await importUsda(db, rows);
    expect(first.inserted).toBe(2);
    const second = await importUsda(db, rows);
    expect(second.inserted).toBe(0);
    const inc = await db.query(
      "SELECT count(*)::int n FROM vendor_incentives vi JOIN vendors v ON v.id=vi.vendor_id WHERE v.name='Corner Mart'",
    );
    expect(inc[0].n).toBe(0);
  });
});

describe("ended vendors hidden from listings", () => {
  const addVendor = async (name: string, address: string | null) => {
    const rows = await db.query(
      "INSERT INTO vendors (name, vendor_type, address, source) VALUES ($1,'grocery_store',$2,'test') RETURNING id",
      [name, address],
    );
    return rows[0].id as number;
  };
  const addIncentive = (vendorId: number, code: string, status: string) =>
    db.query(
      `INSERT INTO vendor_incentives (vendor_id, program_id, status, last_verified_at, source_url)
       SELECT $1, p.id, $2::incentive_status, now(), 'https://example.org' FROM incentive_programs p WHERE p.code=$3`,
      [vendorId, status, code],
    );

  let endedId: number;
  let liveId: number;
  beforeAll(async () => {
    endedId = await addVendor("Ghost Store", null);
    liveId = await addVendor("Ghost Store", "5 Ghost St");
    await addIncentive(endedId, "DUFB", "ended");
    await addIncentive(liveId, "DUFB", "suspended");
  });

  it("default listing returns only the live Ghost Store", async () => {
    const rows = await listVendors(db, { ...parse(""), limit: 1000 });
    expect(rows.filter((r) => r.name === "Ghost Store").map((g) => g.id)).toEqual([liveId]);
  });
  it("program=DUFB listing returns only the live Ghost Store", async () => {
    const rows = await listVendors(db, { ...parse("program=DUFB"), limit: 1000 });
    expect(rows.filter((r) => r.name === "Ghost Store").map((g) => g.id)).toEqual([liveId]);
  });
  it("getVendor still resolves the ended vendor", async () => {
    const v = await getVendor(db, endedId);
    expect(v).not.toBeNull();
    expect(v!.incentives.map((i) => i.status)).toEqual(["ended"]);
    expect(await getVendor(db, 999999)).toBeNull();
  });
  it("vendors with no incentives still appear", async () => {
    await addVendor("Ghost Plain", "6 Ghost St");
    const rows = await listVendors(db, { ...parse(""), limit: 1000 });
    expect(rows.map((r) => r.name)).toContain("Ghost Plain");
  });
  it("vendors with one ended and one active incentive still appear", async () => {
    const id = await addVendor("Ghost Mixed", "7 Ghost St");
    await addIncentive(id, "DUFB", "ended");
    await addIncentive(id, "HIP", "active");
    const rows = await listVendors(db, { ...parse(""), limit: 1000 });
    expect(rows.map((r) => r.id)).toContain(id);
  });
  it("filter is present for every filter combination", () => {
    for (const qs of ["", "program=none", "program=DUFB"]) {
      expect(buildVendorQuery(parse(qs)).text).toContain("e.status <> 'ended'");
    }
  });
});
