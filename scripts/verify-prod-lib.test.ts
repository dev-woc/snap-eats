import { describe, expect, it } from "vitest";
import {
  checkCities,
  checkCoordinates,
  checkNearby,
  NEARBY_POINT,
  NEARBY_QUERY,
  toFiniteNumber,
} from "./verify-prod-lib";

const MALFORMED: unknown[] = [null, undefined, 42, "x", [], { cities: null, vendors: null }, { foo: 1 }];

describe("nearby query", () => {
  it("targets Boston City Hall with a 10 km radius", () => {
    expect(NEARBY_POINT).toEqual({ lat: 42.3603, lng: -71.058, radiusKm: 10 });
    expect(NEARBY_QUERY).toBe("lat=42.3603&lng=-71.0580&radiusKm=10");
  });
});

describe("toFiniteNumber", () => {
  it("accepts numbers and numeric strings, rejects the rest", () => {
    expect(toFiniteNumber(1.5)).toBe(1.5);
    expect(toFiniteNumber("2.25")).toBe(2.25);
    expect(toFiniteNumber(NaN)).toBeNull();
    expect(toFiniteNumber(Infinity)).toBeNull();
    expect(toFiniteNumber("")).toBeNull();
    expect(toFiniteNumber("abc")).toBeNull();
    expect(toFiniteNumber(null)).toBeNull();
    expect(toFiniteNumber(undefined)).toBeNull();
    expect(toFiniteNumber(" 3.5 ")).toBe(3.5);
    expect(toFiniteNumber("-71.058")).toBe(-71.058);
    expect(toFiniteNumber(true)).toBeNull();
    expect(toFiniteNumber({})).toBeNull();
  });
});

describe("checkCities", () => {
  it("passes with more than one distinct city", () => {
    const r = checkCities({ cities: ["Boston", "Worcester", "Springfield"] });
    expect(r.ok).toBe(true);
    expect(r.detail).toContain("3 distinct cities");
  });

  it("fails with only Boston (current prod state)", () => {
    const r = checkCities({ cities: ["Boston"] });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain("Boston");
  });

  it("fails when duplicates/empties leave one distinct city", () => {
    expect(checkCities({ cities: ["Boston", "Boston", "", "  ", 7, null] }).ok).toBe(false);
  });

  it("fails on empty array", () => {
    expect(checkCities({ cities: [] }).ok).toBe(false);
  });

  it("trims before de-duplicating", () => {
    const r = checkCities({ cities: [" Boston", "Boston ", "Boston"] });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain("got 1");
  });

  it("passes when duplicates/blanks still leave two distinct cities", () => {
    const r = checkCities({ cities: ["Boston", "", "Boston", "Worcester", "   "] });
    expect(r.ok).toBe(true);
    expect(r.detail).toContain("2 distinct cities");
  });

  it.each(MALFORMED)("fails without throwing on malformed body %#", (body) => {
    const r = checkCities(body);
    expect(r.ok).toBe(false);
    expect(r.detail.length).toBeGreaterThan(0);
  });
});

describe("checkNearby", () => {
  it("passes with sorted numeric distances", () => {
    const r = checkNearby({ vendors: [{ distance_km: 0.4 }, { distance_km: 0.4 }, { distance_km: 3.1 }] });
    expect(r.ok).toBe(true);
    expect(r.detail).toContain("3 vendors");
  });

  it("accepts numeric-string distances", () => {
    expect(checkNearby({ vendors: [{ distance_km: "0.5" }, { distance_km: "1.25" }] }).ok).toBe(true);
  });

  it("fails on unsorted distances", () => {
    const r = checkNearby({ vendors: [{ distance_km: 2 }, { distance_km: 1 }] });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain("not sorted");
  });

  it("fails on empty vendor list", () => {
    const r = checkNearby({ vendors: [] });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain("no vendors");
  });

  it("compares numeric-string distances numerically, not lexically", () => {
    // "10" < "9" as strings; must still count as sorted.
    expect(checkNearby({ vendors: [{ distance_km: "9" }, { distance_km: "10" }] }).ok).toBe(true);
    expect(checkNearby({ vendors: [{ distance_km: "10" }, { distance_km: "9" }] }).ok).toBe(false);
  });

  it("detects unsorted mixed number/string distances", () => {
    const r = checkNearby({ vendors: [{ distance_km: 0.5 }, { distance_km: "2.0" }, { distance_km: 1 }] });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain("vendor #1");
  });

  it("enforces the radius when maxKm is given", () => {
    const body = { vendors: [{ distance_km: 1 }, { distance_km: "12.5" }] };
    expect(checkNearby(body).ok).toBe(true);
    const r = checkNearby(body, 10);
    expect(r.ok).toBe(false);
    expect(r.detail).toContain("10 km");
    expect(checkNearby({ vendors: [{ distance_km: 9.99 }, { distance_km: 10 }] }, 10).ok).toBe(true);
  });

  it("fails when a vendor lacks a finite distance_km", () => {
    expect(checkNearby({ vendors: [{ distance_km: 1 }, { name: "x" }] }).ok).toBe(false);
    expect(checkNearby({ vendors: [{ distance_km: null }] }).ok).toBe(false);
    expect(checkNearby({ vendors: [{ distance_km: "abc" }] }).ok).toBe(false);
    expect(checkNearby({ vendors: [null] }).ok).toBe(false);
  });

  it.each(MALFORMED)("fails without throwing on malformed body %#", (body) => {
    const r = checkNearby(body);
    expect(r.ok).toBe(false);
    expect(r.detail.length).toBeGreaterThan(0);
  });
});

describe("checkCoordinates", () => {
  it("passes when at least one vendor has coordinates", () => {
    const r = checkCoordinates({
      vendors: [
        { lat: 42.36, lng: -71.06 },
        { lat: null, lng: null },
        { lat: "42.1", lng: "-72.5" },
      ],
    });
    expect(r.ok).toBe(true);
    expect(r.detail).toBe("2 of 3 vendors have coordinates");
  });

  it("fails when every vendor has null coordinates (current prod state)", () => {
    const r = checkCoordinates({ vendors: [{ lat: null, lng: null }, { lat: null, lng: null }] });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain("0 of 2 vendors have coordinates");
  });

  it("accepts coordinates given as numeric strings (Postgres numeric)", () => {
    const r = checkCoordinates({ vendors: [{ lat: "42.3603", lng: "-71.0580" }] });
    expect(r.ok).toBe(true);
    expect(r.detail).toBe("1 of 1 vendors have coordinates");
  });

  it("rejects blank or non-numeric string coordinates", () => {
    expect(checkCoordinates({ vendors: [{ lat: "", lng: "" }, { lat: "n/a", lng: "-71" }] }).ok).toBe(false);
  });

  it("ignores non-object vendor entries", () => {
    expect(checkCoordinates({ vendors: [null, 5, "x", [42, -71]] }).ok).toBe(false);
  });

  it("does not count vendors with only one coordinate", () => {
    expect(checkCoordinates({ vendors: [{ lat: 42.3, lng: null }] }).ok).toBe(false);
  });

  it("fails on empty vendor list", () => {
    const r = checkCoordinates({ vendors: [] });
    expect(r.ok).toBe(false);
    expect(r.detail).toContain("0 of 0");
  });

  it.each(MALFORMED)("fails without throwing on malformed body %#", (body) => {
    const r = checkCoordinates(body);
    expect(r.ok).toBe(false);
    expect(r.detail.length).toBeGreaterThan(0);
  });
});
