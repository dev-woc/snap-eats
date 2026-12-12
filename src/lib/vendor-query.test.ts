import { describe, expect, it } from "vitest";
import { buildVendorQuery, DEFAULT_NEARBY_RADIUS_KM, RADIUS_OPTIONS_KM } from "./vendor-query";

const coords = { lat: 42.36, lng: -71.06 };

describe("buildVendorQuery", () => {
  it("returns an empty string with no filters", () => {
    expect(buildVendorQuery({})).toBe("");
  });

  it("includes program/vendorType/city and skips empty strings", () => {
    expect(buildVendorQuery({ program: "HIP", vendorType: "csa", city: "Boston" })).toBe(
      "program=HIP&vendorType=csa&city=Boston",
    );
    expect(buildVendorQuery({ program: "", vendorType: "farm_stand", city: "" })).toBe("vendorType=farm_stand");
  });

  it("omits lat/lng/radiusKm when coords are absent or null", () => {
    expect(buildVendorQuery({ program: "HIP", radiusKm: 25 })).toBe("program=HIP");
    expect(buildVendorQuery({ program: "HIP", coords: null, radiusKm: 25 })).toBe("program=HIP");
  });

  it("adds lat/lng and the default radius when coords are present", () => {
    expect(DEFAULT_NEARBY_RADIUS_KM).toBe(10);
    expect(buildVendorQuery({ coords })).toBe("lat=42.36&lng=-71.06&radiusKm=10");
  });

  it("uses a custom radius", () => {
    expect(buildVendorQuery({ coords, radiusKm: 25 })).toBe("lat=42.36&lng=-71.06&radiusKm=25");
  });

  it("clamps radius above 50 to 50", () => {
    expect(buildVendorQuery({ coords, radiusKm: 120 })).toBe("lat=42.36&lng=-71.06&radiusKm=50");
  });

  it("falls back to 10 for invalid radii", () => {
    expect(buildVendorQuery({ coords, radiusKm: 0 })).toBe("lat=42.36&lng=-71.06&radiusKm=10");
    expect(buildVendorQuery({ coords, radiusKm: NaN })).toBe("lat=42.36&lng=-71.06&radiusKm=10");
    expect(buildVendorQuery({ coords, radiusKm: -5 })).toBe("lat=42.36&lng=-71.06&radiusKm=10");
    expect(buildVendorQuery({ coords, radiusKm: Infinity })).toBe("lat=42.36&lng=-71.06&radiusKm=10");
  });

  it("URL-encodes a city with spaces and keeps key order", () => {
    expect(buildVendorQuery({ city: "New Bedford", program: "HIP", coords, radiusKm: 5 })).toBe(
      "program=HIP&city=New+Bedford&lat=42.36&lng=-71.06&radiusKm=5",
    );
  });

  it("exposes radius options within the server limit", () => {
    expect([...RADIUS_OPTIONS_KM]).toEqual([5, 10, 25, 50]);
  });
});
