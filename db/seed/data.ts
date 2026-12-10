import hipSource from "./sources/boston-hip-vendors.json";
import type { ProgramCode, VendorType } from "../../src/lib/types";

/**
 * Curated seed data. Boston, MA only.
 *
 * DUFB stores: the six named in docs/PRD.md §3 (the PRD text says "6"; an earlier draft said 7 —
 * only six names are given, so we seed exactly those six).
 *
 * HIP vendors: transcribed from db/seed/sources/boston-hip-vendors.json (City of Boston sources,
 * cited by URL). The seed is an idempotent upsert.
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
  vendor_type: VendorType;
  address: string | null;
  neighborhood: string | null;
  hours: string | null;
  lat: number | null;
  lng: number | null;
  source: string;
  source_url: string;
  program: ProgramCode;
  status: "active" | "suspended";
  status_note: string;
}

const HIP_URL = hipSource.source_urls[0];
const HIP_NOTE =
  "Seed entry — confirm participation and schedule against the current boston.gov / DTA farmers market list before visiting.";
const DUFB_URL = "https://www.boston.gov/departments/food-access";
const DUFB_NOTE =
  "Program currently suspended due to the end of a federal grant; the City is seeking alternate funding. The 50% discount is NOT available right now — check back.";

const hip = (
  name: string,
  vendor_type: VendorType,
  address: string | null,
  neighborhood: string | null,
): SeedVendor => ({
  name,
  vendor_type,
  address,
  neighborhood,
  hours: null,
  lat: null,
  lng: null,
  source: "boston.gov / MA DTA HIP list",
  source_url: HIP_URL,
  program: "HIP",
  status: "active",
  status_note: HIP_NOTE,
});

const dufb = (name: string, address: string | null, neighborhood: string | null): SeedVendor => ({
  name,
  vendor_type: "grocery_store",
  address,
  neighborhood,
  hours: null,
  lat: null,
  lng: null,
  source: "PRD §3 (boston.gov Office of Food Justice DUFB list)",
  source_url: DUFB_URL,
  program: "DUFB",
  status: "suspended",
  status_note: DUFB_NOTE,
});

export const VENDORS: SeedVendor[] = [
  ...hipSource.vendors.map((v) => hip(v.name, v.vendor_type as VendorType, v.address, v.neighborhood)),

  dufb("La Union Market and Butchery", null, "East Boston"),
  dufb("Bella's Market", null, null),
  dufb("El Valle de la Sultana", null, null),
  dufb("Davey's Super Market", null, "Roxbury"),
  dufb("Nubian Markets", null, "Roxbury"),
  dufb("Dorchester Food Co-op", null, "Dorchester"),
];
