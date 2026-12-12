import { describe, expect, it } from "vitest";
import { GEO_DENIED, GEO_FAILED, GEO_UNSUPPORTED, geoErrorMessage, isGeolocationSupported } from "./geolocation";

describe("isGeolocationSupported", () => {
  it("is false for undefined/null/non-objects", () => {
    expect(isGeolocationSupported(undefined)).toBe(false);
    expect(isGeolocationSupported(null)).toBe(false);
    expect(isGeolocationSupported("navigator")).toBe(false);
    expect(isGeolocationSupported(42)).toBe(false);
  });

  it("is false when geolocation is missing or nullish", () => {
    expect(isGeolocationSupported({})).toBe(false);
    expect(isGeolocationSupported({ geolocation: undefined })).toBe(false);
    expect(isGeolocationSupported({ geolocation: null })).toBe(false);
  });

  it("is true when geolocation is present", () => {
    expect(isGeolocationSupported({ geolocation: { getCurrentPosition() {} } })).toBe(true);
  });
});

describe("geoErrorMessage", () => {
  it("maps permission denied (code 1) to the denied message", () => {
    expect(geoErrorMessage({ code: 1 })).toBe(GEO_DENIED);
  });

  it("maps unavailable/timeout/unknown codes to the generic message", () => {
    expect(geoErrorMessage({ code: 2 })).toBe(GEO_FAILED);
    expect(geoErrorMessage({ code: 3 })).toBe(GEO_FAILED);
    expect(geoErrorMessage({ code: 99 })).toBe(GEO_FAILED);
    expect(geoErrorMessage({})).toBe(GEO_FAILED);
  });

  it("maps null/undefined to the generic message", () => {
    expect(geoErrorMessage(null)).toBe(GEO_FAILED);
    expect(geoErrorMessage(undefined)).toBe(GEO_FAILED);
  });
});

describe("messages", () => {
  it("keeps the page wording", () => {
    expect(GEO_UNSUPPORTED).toBe("Your browser doesn't support location. Pick a city instead.");
    expect(GEO_DENIED).toBe("Location permission was denied. Allow location access or pick a city instead.");
    expect(GEO_FAILED).toBe("Could not get your location. Try again or pick a city.");
  });
});
