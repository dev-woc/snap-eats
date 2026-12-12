// Pure, React-free builder for the `GET /api/vendors` query string.
// Server-side limit mirrors MAX_RADIUS_KM in src/lib/filters.ts.

export const RADIUS_OPTIONS_KM = [5, 10, 25, 50] as const;
export const DEFAULT_NEARBY_RADIUS_KM = 10;
const MAX_RADIUS_KM = 50;

export interface VendorQueryInput {
  program?: string;
  vendorType?: string;
  city?: string;
  coords?: { lat: number; lng: number } | null;
  radiusKm?: number;
}

/** Normalise a radius to (0, 50]; non-finite or ≤ 0 falls back to the default. */
export function normalizeRadiusKm(radiusKm: number | undefined): number {
  if (radiusKm === undefined || !Number.isFinite(radiusKm) || radiusKm <= 0) {
    return DEFAULT_NEARBY_RADIUS_KM;
  }
  return Math.min(radiusKm, MAX_RADIUS_KM);
}

/** Returns the URLSearchParams string (no leading `?`). */
export function buildVendorQuery(input: VendorQueryInput): string {
  const q = new URLSearchParams();
  if (input.program) q.set("program", input.program);
  if (input.vendorType) q.set("vendorType", input.vendorType);
  if (input.city) q.set("city", input.city);
  if (input.coords) {
    q.set("lat", String(input.coords.lat));
    q.set("lng", String(input.coords.lng));
    q.set("radiusKm", String(normalizeRadiusKm(input.radiusKm)));
  }
  return q.toString();
}

/**
 * Formats `distance_km` (number or numeric string from the API) as "1.2 km".
 * Returns null for null/undefined/empty/non-numeric values so callers never render "NaN km".
 */
export function formatDistanceKm(distanceKm: number | string | null | undefined): string | null {
  if (distanceKm === null || distanceKm === undefined) return null;
  if (typeof distanceKm === "string" && distanceKm.trim() === "") return null;
  const n = typeof distanceKm === "number" ? distanceKm : Number(distanceKm);
  if (!Number.isFinite(n) || n < 0) return null;
  return `${n.toFixed(1)} km`;
}
