// Pure, React-free helpers for the home page "Use my location" flow.

export const GEO_UNSUPPORTED = "Your browser doesn't support location. Pick a city instead.";
export const GEO_DENIED = "Location permission was denied. Allow location access or pick a city instead.";
export const GEO_FAILED = "Could not get your location. Try again or pick a city.";

/** GeolocationPositionError.PERMISSION_DENIED */
const PERMISSION_DENIED = 1;

/** True when `nav` (normally `navigator`) exposes a usable `geolocation` object. */
export function isGeolocationSupported(nav: unknown): boolean {
  if (nav === undefined || nav === null || (typeof nav !== "object" && typeof nav !== "function")) {
    return false;
  }
  if (!("geolocation" in nav)) return false;
  const geo = (nav as { geolocation?: unknown }).geolocation;
  return geo !== undefined && geo !== null;
}

/** Maps a geolocation error to a user-facing message: code 1 → denied, anything else → failed. */
export function geoErrorMessage(err: { code?: number } | null | undefined): string {
  return err?.code === PERMISSION_DENIED ? GEO_DENIED : GEO_FAILED;
}
