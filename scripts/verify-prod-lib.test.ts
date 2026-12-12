import { describe, expect, it } from "vitest";
import { checkCities, checkCoordinates, checkNearby, toFiniteNumber } from "./verify-prod-lib";

const MALFORMED: unknown[] = [null, undefined, 42, "x", [], { cities: null, vendors: null }, { foo: 1 }];

describe("toFiniteNumber", () => {
  it("accepts numbers and numeric strings, rejects the rest", () => {
    expect(toFiniteNumber(1.5)).toBe(1.5);
    expect(toFiniteNumber("2.25")).toBe(2.25);
    expect(toFiniteNumber(NaN)).toBeNull();
    expect(toFiniteNumber(Infinity)).toBeNull();
    expect(toFiniteNumber("")).toBeNull();
    expect(toFiniteNumber("abc")).toBeNull();
    expect(toFiniteNumber(null)).toBeNull();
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
    expect(checkNearby({ vendors: [] }).ok).toBe(false);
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

  it("does not count vendors with only one coordinate", () => {
    expect(checkCoordinates({ vendors: [{ lat: 42.3, lng: null }] }).ok).toBe(false);
  });

  it("fails on empty vendor list", () => {
    expect(checkCoordinates({ vendors: [] }).detail).toContain("0 of 0");
  });

  it.each(MALFORMED)("fails without throwing on malformed body %#", (body) => {
    const r = checkCoordinates(body);
    expect(r.ok).toBe(false);
    expect(r.detail.length).toBeGreaterThan(0);
  });
});
