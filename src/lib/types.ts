export const VENDOR_TYPES = [
  "farmers_market",
  "farm_stand",
  "mobile_market",
  "csa",
  "grocery_store",
] as const;
export type VendorType = (typeof VENDOR_TYPES)[number];

export const PROGRAM_CODES = ["HIP", "DUFB"] as const;
export type ProgramCode = (typeof PROGRAM_CODES)[number];

export type IncentiveStatus = "active" | "suspended" | "ended";

export const VENDOR_TYPE_LABELS: Record<VendorType, string> = {
  farmers_market: "Farmers market",
  farm_stand: "Farm stand",
  mobile_market: "Mobile market",
  csa: "CSA",
  grocery_store: "Grocery store",
};

export interface VendorIncentive {
  code: ProgramCode;
  name: string;
  description: string;
  benefit_text: string;
  funding_source: string;
  status: IncentiveStatus;
  status_note: string | null;
  last_verified_at: string;
  source_url: string | null;
}

export interface Vendor {
  id: number;
  name: string;
  vendor_type: VendorType;
  address: string | null;
  city: string;
  neighborhood: string | null;
  lat: number | null;
  lng: number | null;
  hours: string | null;
  accepts_snap: boolean;
  source: string;
  source_url: string | null;
  distance_km: number | null;
  incentives: VendorIncentive[];
}
