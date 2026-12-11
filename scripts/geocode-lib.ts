/** Pure helpers for scripts/geocode-vendors.ts (no network). */

export const MA_LAT_RANGE = [41.2, 42.9] as const;
export const MA_LNG_RANGE = [-73.6, -69.9] as const;

export interface NominatimResult {
  lat: string;
  lon: string;
  osm_type?: string;
  osm_id?: number;
  display_name?: string;
}

export interface QuerySpec {
  /** Street address with a house number, if the query is structured. */
  street?: string;
  /** Free-text query, used for descriptive addresses with no house number. */
  q?: string;
  city: string;
}

export function buildQuery(spec: QuerySpec): string {
  const p = new URLSearchParams();
  if (spec.q) {
    p.set("q", spec.q);
  } else {
    p.set("street", spec.street ?? "");
    p.set("city", spec.city);
    p.set("state", "Massachusetts");
  }
  p.set("countrycodes", "us");
  p.set("format", "jsonv2");
  p.set("limit", "1");
  return p.toString();
}

/** House number the query asked for (first leading digit run), or null for free-text / no number. */
export function houseNumber(spec: QuerySpec): number | null {
  if (spec.q || !spec.street) return null;
  const m = /^\s*(\d+)/.exec(spec.street);
  return m ? Number(m[1]) : null;
}

export type Accepted =
  | { ok: true; lat: number; lng: number; osm_type: string | null; osm_id: number | null; display_name: string }
  | { ok: false; reason: string };

export function acceptResult(results: unknown, spec: QuerySpec): Accepted {
  if (!Array.isArray(results) || results.length === 0) return { ok: false, reason: "no match from Nominatim" };
  const r = results[0] as NominatimResult;
  const lat = Number(r.lat);
  const lng = Number(r.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, reason: "unparseable coordinates" };
  if (lat < MA_LAT_RANGE[0] || lat > MA_LAT_RANGE[1] || lng < MA_LNG_RANGE[0] || lng > MA_LNG_RANGE[1]) {
    return { ok: false, reason: `point (${lat}, ${lng}) is outside Massachusetts bounds` };
  }
  const display = r.display_name ?? "";
  const num = houseNumber(spec);
  if (num !== null && !new RegExp(`(^|[^0-9])${num}([^0-9]|$)`).test(display)) {
    return { ok: false, reason: `street-level match only: house number ${num} not in "${display}"` };
  }
  return { ok: true, lat, lng, osm_type: r.osm_type ?? null, osm_id: r.osm_id ?? null, display_name: display };
}
