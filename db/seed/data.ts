import hipSource from "./sources/boston-hip-vendors.json";
import maSource from "./sources/ma-hip-vendors.json";
import dufbSource from "./sources/boston-dufb-stores.json";
import type { ProgramCode, VendorType } from "../../src/lib/types";

/**
 * Curated seed data. Boston HIP + DUFB, plus statewide HIP rows (non-Boston MA cities). Idempotent upsert; vendors dropped from these lists are marked
 * `ended` by seed() (never deleted).
 *
 * DUFB stores: db/seed/sources/boston-dufb-stores.json (the six named in docs/PRD.md section 3).
 * HIP vendors: db/seed/sources/boston-hip-vendors.json (City of Boston sources). Each row may carry its
 * own source_url / last_verified_at; otherwise the file-level values apply.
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
  lat: null,
  lng: null,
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
  lat: null,
  lng: null,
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
  lat: null,
  lng: null,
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
