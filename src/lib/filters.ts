import { PROGRAM_CODES, VENDOR_TYPES, type ProgramCode, type VendorType } from "./types";

export interface VendorFilters {
  program?: ProgramCode | "none";
  vendorType?: VendorType;
  acceptsSnap?: boolean;
  city?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  limit: number;
}

export const DEFAULT_RADIUS_KM = 5;
export const MAX_RADIUS_KM = 50;
export const DEFAULT_LIMIT = 100;
export const MAX_LIMIT = 200;
export const MAX_CITY_LENGTH = 100;

type ParseResult = { ok: true; filters: VendorFilters } | { ok: false; error: string };

type Params = URLSearchParams | Record<string, string | string[] | undefined>;

function get(params: Params, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const v = params[key];
  return Array.isArray(v) ? v[0] : v;
}

/** Parse + validate query-string filters. Empty strings are treated as "not set". */
export function parseVendorFilters(params: Params): ParseResult {
  const filters: VendorFilters = { limit: DEFAULT_LIMIT };

  const program = get(params, "program");
  if (program) {
    const up = program.toUpperCase();
    if (up === "NONE") filters.program = "none";
    else if ((PROGRAM_CODES as readonly string[]).includes(up)) filters.program = up as ProgramCode;
    else return { ok: false, error: "program must be HIP, DUFB or none" };
  }

  const type = get(params, "vendorType") ?? get(params, "vendor_type");
  if (type) {
    if (!(VENDOR_TYPES as readonly string[]).includes(type)) {
      return { ok: false, error: `vendorType must be one of ${VENDOR_TYPES.join(", ")}` };
    }
    filters.vendorType = type as VendorType;
  }

  const snap = get(params, "acceptsSnap") ?? get(params, "snap");
  if (snap) {
    if (snap !== "true" && snap !== "false") return { ok: false, error: "acceptsSnap must be true or false" };
    filters.acceptsSnap = snap === "true";
  }

  const cityRaw = get(params, "city")?.trim();
  if (cityRaw && cityRaw.toLowerCase() !== "all") {
    if (cityRaw.length > MAX_CITY_LENGTH) {
      return { ok: false, error: `city must be at most ${MAX_CITY_LENGTH} characters` };
    }
    filters.city = cityRaw;
  }

  const latRaw =get(params, "lat");
  const lngRaw = get(params, "lng");
  if (latRaw || lngRaw) {
    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (!latRaw || !lngRaw || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return { ok: false, error: "lat and lng must both be valid numbers" };
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return { ok: false, error: "lat/lng out of range" };
    }
    filters.lat = lat;
    filters.lng = lng;
    const radiusRaw = get(params, "radiusKm") ?? get(params, "radius_km");
    const radius = radiusRaw ? Number(radiusRaw) : DEFAULT_RADIUS_KM;
    if (!Number.isFinite(radius) || radius <= 0 || radius > MAX_RADIUS_KM) {
      return { ok: false, error: `radiusKm must be between 0 and ${MAX_RADIUS_KM}` };
    }
    filters.radiusKm = radius;
  }

  const limitRaw = get(params, "limit");
  if (limitRaw) {
    const limit = Number(limitRaw);
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      return { ok: false, error: `limit must be an integer between 1 and ${MAX_LIMIT}` };
    }
    filters.limit = limit;
  }

  return { ok: true, filters };
}
