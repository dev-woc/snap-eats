import hipSource from "./sources/boston-hip-vendors.json";
import maSource from "./sources/ma-hip-vendors.json";
import dufbSource from "./sources/boston-dufb-stores.json";
import geocodes from "./sources/geocodes.json";
import type { ProgramCode, VendorType } from "../../src/lib/types";

/**
 * Curated seed data. Boston HIP + DUFB, plus statewide HIP rows (non-Boston MA cities). Idempotent upsert; vendors dropped from these lists are marked
 * `ended` by seed() (never deleted).
 *
 * DUFB stores: db/seed/sources/boston-dufb-stores.json (the six named in docs/PRD.md section 3).
 * HIP vendors: db/seed/sources/boston-hip-vendors.json (City of Boston sources). Each row may carry its
 * own source_url / last_verified_at; otherwise the file-level values apply.
 *
 * Coordinates (WAY-71): lat/lng come from the cached Nominatim / OpenStreetMap results in
 * db/seed/sources/geocodes.json (ODbL; regenerate with `npm run geocode:vendors`). Vendors without an `ok`
 * entry keep null coordinates and a failed/no_address geocode_status; see GEOCODE_FAILURES.
 *
 * Last re-verification (WAY-54, 2026-12-10): performed against live sources via web research. HIP stays at
 * 20 farmers-market/farm-stand rows (confirmed unchanged against boston.gov) plus 2 newly-sourced
 * mobile_market/csa rows (Fresh Truck; The Trustees Mobile Market HIP CSA). DUFB grew from 6 to 8 stores
 * (added Brother's Supermarket, Happy Market & Spirits, per the City's April 2026 flyer) and all 8 now have
 * real addresses; status stays `suspended` per boston.gov (page last-updated 2026-07-02). See
 * db/seed/sources/*.json `_comment` fields for the full source list checked.
 */

export const SEED_VERIFIED_AT = "2026-12-10T00:00:00Z";

export const PROGRAMS = [
  {
    code: "HIP" as ProgramCode,
    name: "Healthy Incentives Program (HIP)",
    description:
      "Massachusetts DTA program: SNAP households automatically get money back on their EBT card when buying fresh fruits and vegetables from participating farmers markets, farm stands, mobile markets and CSAs. Not available at grocery stores or restaurants.",
    benefit_text:
      "$40–$80 per month (by household size) back on your EBT card for fresh fruits and vegetables. You need at least $0.01 remaining SNAP balance to trigger it.",
    funding_source: "State-funded, Massachusetts Department of Transitional Assistance (DTA)",
  },
  {
    code: "DUFB" as ProgramCode,
    name: "Boston Double Up Food Bucks (DUFB)",
    description:
      "City of Boston (Office of Food Justice) program at a short list of participating grocery stores.",
    benefit_text: "50% off fresh fruits and vegetables, up to $20 per day — when the program is running.",
    funding_source: "City of Boston and USDA GusNIP",
  },
];

export interface SeedVendor {
  name: string;
  city: string;
  vendor_type: VendorType;
  address: string | null;
  neighborhood: string | null;
  hours: string | null;
  lat: number | null;
  lng: number | null;
  source: string;
  source_url: string;
  last_verified_at: string;
  program: ProgramCode;
  status: "active" | "suspended" | "ended";
  status_note: string;
  geocode_source?: string | null;
  geocoded_at?: string | null;
  geocode_status?: "ok" | "failed" | "no_address";
}

interface GeocodeEntry {
  name: string;
  status: "ok" | "failed" | "no_address";
  lat: number | null;
  lng: number | null;
  reason?: string;
}

const GEOCODE_BY_NAME = new Map<string, GeocodeEntry>(
  (geocodes.entries as GeocodeEntry[]).map((e) => [e.name, e]),
);

/** Coordinates + citation for a vendor from the cached geocodes (null coords unless status is ok). */
function geo(name: string) {
  const e = GEOCODE_BY_NAME.get(name);
  if (e && e.status === "ok" && e.lat !== null && e.lng !== null) {
    return {
      lat: e.lat,
      lng: e.lng,
      geocode_source: geocodes.source,
      geocoded_at: geocodes.geocoded_at,
      geocode_status: "ok" as const,
    };
  }
  return {
    lat: null,
    lng: null,
    geocode_source: null,
    geocoded_at: null,
    geocode_status: e && e.status === "no_address" ? ("no_address" as const) : ("failed" as const),
  };
}

const HIP_URL = hipSource.source_urls[0];
const HIP_NOTE =
  "Seed entry — confirm participation and schedule against the current boston.gov / DTA farmers market list before visiting.";

interface HipRow {
  name: string;
  address: string | null;
  neighborhood: string | null;
  vendor_type: string;
  source_url?: string;
  last_verified_at?: string;
}

const hip = (r: HipRow): SeedVendor => ({
  name: r.name,
  city: "Boston",
  vendor_type: r.vendor_type as VendorType,
  address: r.address,
  neighborhood: r.neighborhood,
  hours: null,
  ...geo(r.name),
  source: "boston.gov / MA DTA HIP list",
  source_url: r.source_url ?? HIP_URL,
  last_verified_at: r.last_verified_at ?? hipSource.last_verified_at,
  program: "HIP",
  status: "active",
  status_note: HIP_NOTE,
});

interface MaRow extends HipRow {
  city: string;
  source_url: string;
}

const MA_NOTE =
  "Listed by DTA as a HIP vendor in 2021–2022 onboarding pages (not a confirmed current list) — confirm participation at dtafinder.com before visiting.";

const maHip = (r: MaRow): SeedVendor => ({
  name: r.name,
  city: r.city,
  vendor_type: r.vendor_type as VendorType,
  address: r.address,
  neighborhood: r.neighborhood,
  hours: null,
  ...geo(r.name),
  source: "mass.gov DTA HIP vendor list",
  source_url: r.source_url,
  last_verified_at: r.last_verified_at ?? maSource.last_verified_at,
  program: "HIP",
  status: "active",
  status_note: MA_NOTE,
});

const DUFB_URL =dufbSource.source_urls[0];

const dufb = (r: { name: string; address: string | null; neighborhood: string | null }): SeedVendor => ({
  name: r.name,
  city: "Boston",
  vendor_type: "grocery_store",
  address: r.address,
  neighborhood: r.neighborhood,
  hours: null,
  ...geo(r.name),
  source: "boston.gov Office of Food Justice DUFB list / April 2026 flyer",
  source_url: DUFB_URL,
  last_verified_at: dufbSource.last_verified_at,
  program: "DUFB",
  status: dufbSource.status as SeedVendor["status"],
  status_note: dufbSource.status_note,
});

export const VENDORS: SeedVendor[] = [
  ...(hipSource.vendors as HipRow[]).map(hip),
  ...(maSource.vendors as MaRow[]).map(maHip),
  ...dufbSource.stores.map(dufb),
];

/** Vendors without coordinates (failed or no street address), with reasons. Logged by the seed runner. */
export const GEOCODE_FAILURES: { name: string; status: string; reason: string }[] = VENDORS.filter(
  (v) => v.geocode_status !== "ok",
).map((v) => ({
  name: v.name,
  status: v.geocode_status ?? "failed",
  reason: GEOCODE_BY_NAME.get(v.name)?.reason ?? "not present in geocodes.json",
}));
