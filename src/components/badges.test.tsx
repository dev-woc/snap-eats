import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { VendorCard } from "./VendorCard";
import { VendorDetail } from "./VendorDetail";
import type { Vendor, VendorIncentive } from "@/lib/types";

const inc = (code: "HIP" | "DUFB", status: VendorIncentive["status"]): VendorIncentive => ({
  code,
  name: code,
  description: "d",
  benefit_text: code === "HIP" ? "$40–$80 per month back" : "50% off up to $20 a day",
  funding_source: "f",
  status,
  status_note: status === "suspended" ? "Program currently suspended" : null,
  last_verified_at: "2026-12-10T00:00:00Z",
  source_url: null,
});
const vendor = (incentives: VendorIncentive[]): Vendor => ({
  id: 1, name: "V", vendor_type: "grocery_store", address: null, city: "Boston", neighborhood: null,
  lat: null, lng: null, hours: null, accepts_snap: true, source: "s", source_url: null, distance_km: null, incentives,
});

describe("display", () => {
  it("DUFB suspended renders 'currently suspended' and no active-discount claim", () => {
    const v = vendor([inc("DUFB", "suspended")]);
    for (const html of [renderToStaticMarkup(<VendorCard vendor={v} />), renderToStaticMarkup(<VendorDetail vendor={v} />)]) {
      expect(html).toContain("currently suspended");
      expect(html).not.toContain("50% off");
      expect(html).not.toContain("DUFB — active");
    }
  });
  it("HIP active shows 'HIP eligible' and benefit text", () => {
    const html = renderToStaticMarkup(<VendorDetail vendor={vendor([inc("HIP", "active")])} />);
    expect(html).toContain("HIP eligible");
    expect(html).toContain("$40–$80");
  });
  it("plain SNAP vendor is visually distinct", () => {
    const html = renderToStaticMarkup(<VendorCard vendor={vendor([])} />);
    expect(html).toContain("badge-snap");
    expect(html).not.toContain("HIP eligible");
  });
});
