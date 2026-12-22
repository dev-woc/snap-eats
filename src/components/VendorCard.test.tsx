import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { VendorCard } from "./VendorCard";
import type { Vendor, VendorIncentive } from "@/lib/types";

const inc = (overrides: Partial<VendorIncentive> = {}): VendorIncentive => ({
  code: "HIP",
  name: "HIP",
  description: "d",
  benefit_text: "$40–$80 per month back",
  funding_source: "f",
  status: "active",
  status_note: null,
  last_verified_at: "2026-12-10T00:00:00Z",
  source_url: null,
  ...overrides,
});

const vendor = (overrides: Partial<Vendor> = {}): Vendor => ({
  id: 1,
  name: "Ashmont Farmers Market",
  vendor_type: "farmers_market",
  address: null,
  city: "Boston",
  neighborhood: null,
  lat: null,
  lng: null,
  hours: null,
  accepts_snap: true,
  source: "s",
  source_url: null,
  distance_km: null,
  incentives: [],
  ...overrides,
});

describe("VendorCard", () => {
  it("renders exactly one <a>, containing the vendor name and its badges", () => {
    const html = renderToStaticMarkup(
      <VendorCard vendor={vendor({ incentives: [inc()] })} />,
    );
    const anchors = html.match(/<a /g) ?? [];
    expect(anchors.length).toBe(1);
    expect(html).toMatch(/<a [^>]*href="\/vendors\/1"/);
    expect(html).toContain("Ashmont Farmers Market");
    expect(html).toContain('data-testid="badge-HIP"');
  });

  it("shows the plain SNAP-accepted badge, still inside the single link, when there are no incentives", () => {
    const html = renderToStaticMarkup(
      <VendorCard vendor={vendor({ incentives: [], accepts_snap: true })} />,
    );
    const anchors = html.match(/<a /g) ?? [];
    expect(anchors.length).toBe(1);
    expect(html).toContain('data-testid="badge-snap"');
  });
});
