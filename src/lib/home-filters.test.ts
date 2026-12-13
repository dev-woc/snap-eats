import { describe, expect, it } from "vitest";
import { homeFiltersToQuery, readHomeFilters, resultsSummary, VENDORS_LOAD_ERROR } from "./home-filters";

describe("readHomeFilters", () => {
  it("returns empty strings and invalid=false for no params", () => {
    expect(readHomeFilters({})).toEqual({ city: "", program: "", vendorType: "", invalid: false });
  });

  it("reads valid program/vendorType/city", () => {
    expect(readHomeFilters({ program: "HIP", vendorType: "farm_stand", city: "Boston" })).toEqual({
      city: "Boston",
      program: "HIP",
      vendorType: "farm_stand",
      invalid: false,
    });
  });

  it("normalises program casing and takes the first value of arrays", () => {
    expect(readHomeFilters({ program: ["hip", "DUFB"] }).program).toBe("HIP");
    expect(readHomeFilters({ program: "none" }).program).toBe("none");
  });

  it("drops an invalid program but keeps other filters", () => {
    expect(readHomeFilters({ program: "BOGUS", vendorType: "csa" })).toEqual({
      city: "",
      program: "",
      vendorType: "csa",
      invalid: true,
    });
  });

  it("drops an invalid vendorType", () => {
    expect(readHomeFilters({ program: "HIP", vendorType: "spaceship" })).toEqual({
      city: "",
      program: "HIP",
      vendorType: "",
      invalid: true,
    });
  });

  it("drops an over-long city", () => {
    const r = readHomeFilters({ city: "x".repeat(101) });
    expect(r.city).toBe("");
    expect(r.invalid).toBe(true);
  });

  it("ignores lat/lng/radiusKm entirely, even when malformed", () => {
    expect(readHomeFilters({ lat: "nope", lng: "1", radiusKm: "999" })).toEqual({
      city: "",
      program: "",
      vendorType: "",
      invalid: false,
    });
  });
});

describe("homeFiltersToQuery", () => {
  it("omits empty values and has no leading ?", () => {
    expect(homeFiltersToQuery({ city: "", program: "", vendorType: "" })).toBe("");
    expect(homeFiltersToQuery({ city: "", program: "HIP", vendorType: "farm_stand" })).toBe(
      "program=HIP&vendorType=farm_stand",
    );
  });

  it("round-trips through the URL", () => {
    const filters = { city: "New Bedford", program: "DUFB", vendorType: "mobile_market" };
    const q = homeFiltersToQuery(filters);
    expect(q.startsWith("?")).toBe(false);
    const sp = Object.fromEntries(new URLSearchParams(q));
    expect(readHomeFilters(sp)).toEqual({ ...filters, invalid: false });
  });
});

describe("resultsSummary", () => {
  it("words 0, 1 and n results", () => {
    expect(resultsSummary(0)).toBe("No vendors match these filters");
    expect(resultsSummary(1)).toBe("1 vendor");
    expect(resultsSummary(2)).toBe("2 vendors");
    expect(resultsSummary(37)).toBe("37 vendors");
  });
});

describe("VENDORS_LOAD_ERROR", () => {
  it("is the friendly copy", () => {
    expect(VENDORS_LOAD_ERROR).toBe("We couldn't load vendors. Check your connection and try again.");
  });
});
