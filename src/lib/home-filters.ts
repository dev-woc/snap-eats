// Pure, React-free helpers for the home page's URL-backed filters.
import { parseVendorFilters } from "./filters";
import { buildVendorQuery } from "./vendor-query";

export type HomeFilters = {
  city: string;
  program: string;
  vendorType: string;
};

export type ReadHomeFiltersResult = HomeFilters & {
  /** True when at least one supplied filter was rejected and dropped. */
  invalid: boolean;
};

export const VENDORS_LOAD_ERROR = "We couldn't load vendors. Check your connection and try again.";

type SearchParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/**
 * Read city/program/vendorType from page searchParams. Each value is validated on its own
 * with `parseVendorFilters`; rejected values are dropped (and `invalid` is set) rather than
 * failing the whole page. Location params (lat/lng/radiusKm) are ignored: the server path
 * never uses location, and coords are kept out of the URL for privacy.
 */
export function readHomeFilters(searchParams: SearchParams): ReadHomeFiltersResult {
  let invalid = false;

  const programRaw = first(searchParams.program);
  let program = "";
  if (programRaw) {
    const p = parseVendorFilters({ program: programRaw });
    if (p.ok && p.filters.program) program = p.filters.program;
    else invalid = true;
  }

  const typeRaw = first(searchParams.vendorType);
  let vendorType = "";
  if (typeRaw) {
    const p = parseVendorFilters({ vendorType: typeRaw });
    if (p.ok && p.filters.vendorType) vendorType = p.filters.vendorType;
    else invalid = true;
  }

  const cityRaw = first(searchParams.city);
  let city = "";
  if (cityRaw) {
    const p = parseVendorFilters({ city: cityRaw });
    if (p.ok) city = p.filters.city ?? "";
    else invalid = true;
  }

  return { city, program, vendorType, invalid };
}

/** Query string (no leading `?`) for the home page URL; empty values are omitted. */
export function homeFiltersToQuery({ city, program, vendorType }: HomeFilters): string {
  return buildVendorQuery({ city, program, vendorType });
}

export function resultsSummary(n: number): string {
  if (n === 0) return "No vendors match these filters";
  if (n === 1) return "1 vendor";
  return `${n} vendors`;
}
