/**
 * WAY-188: pure checks for `npm run verify:prod`. No network, never throws on bad input.
 * See docs/ops-prod-data.md.
 */

/** Acceptance point for the `nearby` check: Boston City Hall, 10 km radius. */
export const NEARBY_POINT = { lat: 42.3603, lng: -71.058, radiusKm: 10 } as const;

/** Query string for /api/vendors at NEARBY_POINT: "lat=42.3603&lng=-71.0580&radiusKm=10". */
export const NEARBY_QUERY = `lat=${NEARBY_POINT.lat.toFixed(4)}&lng=${NEARBY_POINT.lng.toFixed(4)}&radiusKm=${NEARBY_POINT.radiusKm}`;

export interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Finite number, or a non-empty string that parses to a finite number (Postgres numeric). */
export function toFiniteNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function describe(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

/** /api/cities: ok iff `cities` is an array with more than one distinct non-empty string. */
export function checkCities(body: unknown): CheckResult {
  const name = "cities";
  if (!isRecord(body)) return { name, ok: false, detail: `expected a JSON object, got ${describe(body)}` };
  const cities = body.cities;
  if (!Array.isArray(cities)) {
    return { name, ok: false, detail: `expected "cities" to be an array, got ${describe(cities)}` };
  }
  const distinct = [
    ...new Set(cities.filter((c): c is string => typeof c === "string" && c.trim() !== "").map((c) => c.trim())),
  ];
  const preview = distinct.slice(0, 10).join(", ") + (distinct.length > 10 ? ", ..." : "");
  if (distinct.length > 1) {
    return { name, ok: true, detail: `${distinct.length} distinct cities (${preview})` };
  }
  return {
    name,
    ok: false,
    detail:
      `expected more than one distinct city, got ${distinct.length}` +
      (distinct.length ? ` (${preview})` : "") +
      " -- statewide migration/seed likely not applied",
  };
}

/**
 * /api/vendors?lat&lng&radiusKm: non-empty, every vendor has finite distance_km, non-decreasing,
 * and (when maxKm is given) none beyond the requested radius.
 */
export function checkNearby(body: unknown, maxKm?: number): CheckResult {
  const name = "nearby";
  if (!isRecord(body)) return { name, ok: false, detail: `expected a JSON object, got ${describe(body)}` };
  const vendors = body.vendors;
  if (!Array.isArray(vendors)) {
    return { name, ok: false, detail: `expected "vendors" to be an array, got ${describe(vendors)}` };
  }
  if (vendors.length === 0) {
    return { name, ok: false, detail: "no vendors near the query point -- coordinates likely missing in DB" };
  }
  const distances: number[] = [];
  for (let i = 0; i < vendors.length; i++) {
    const v = vendors[i];
    const d = isRecord(v) ? toFiniteNumber(v.distance_km) : null;
    if (d === null) {
      const got = isRecord(v) ? JSON.stringify(v.distance_km) ?? "undefined" : describe(v);
      return { name, ok: false, detail: `vendor #${i} has no finite numeric distance_km (got ${got})` };
    }
    distances.push(d);
  }
  for (let i = 1; i < distances.length; i++) {
    if (distances[i] < distances[i - 1]) {
      return {
        name,
        ok: false,
        detail: `distances not sorted ascending: vendor #${i - 1} = ${distances[i - 1]} km, vendor #${i} = ${distances[i]} km`,
      };
    }
  }
  const max = distances[distances.length - 1];
  // Small tolerance: the API may serialise distance_km with rounding.
  if (maxKm !== undefined && max > maxKm + 1e-6) {
    return { name, ok: false, detail: `vendor at ${max} km is outside the requested ${maxKm} km radius` };
  }
  return {
    name,
    ok: true,
    detail: `${vendors.length} vendors, sorted by distance (${distances[0].toFixed(2)}-${max.toFixed(2)} km)`,
  };
}

/** /api/vendors (no filters): ok iff at least one vendor has finite lat and lng. */
export function checkCoordinates(body: unknown): CheckResult {
  const name = "coordinates";
  if (!isRecord(body)) return { name, ok: false, detail: `expected a JSON object, got ${describe(body)}` };
  const vendors = body.vendors;
  if (!Array.isArray(vendors)) {
    return { name, ok: false, detail: `expected "vendors" to be an array, got ${describe(vendors)}` };
  }
  const withCoords = vendors.filter(
    (v) => isRecord(v) && toFiniteNumber(v.lat) !== null && toFiniteNumber(v.lng) !== null,
  ).length;
  const detail = `${withCoords} of ${vendors.length} vendors have coordinates`;
  if (withCoords > 0) return { name, ok: true, detail };
  return {
    name,
    ok: false,
    detail: `${detail} -- geocode migration/seed likely not applied`,
  };
}
