import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { VendorDetail, directionsUrl, isPublicNote } from "./VendorDetail";
import type { Vendor, VendorIncentive } from "@/lib/types";

const MAPS_PREFIX = "https://www.google.com/maps/dir/?api=1&destination=";
// renderToStaticMarkup escapes "&" in attribute values.
const MAPS_PREFIX_HTML = MAPS_PREFIX.replace(/&/g, "&amp;");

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
  id: 1, name: "V", vendor_type: "grocery_store", address: null, city: "Boston", neighborhood: null,
  lat: null, lng: null, hours: null, accepts_snap: true, source: "s", source_url: null, distance_km: null,
  incentives: [],
  ...overrides,
});
const render = (v: Vendor) => renderToStaticMarkup(<VendorDetail vendor={v} />);

describe("directionsUrl", () => {
  it("builds a Google Maps directions URL with city", () => {
    expect(directionsUrl({ address: "1 Main St", city: "Boston" })).toBe(
      MAPS_PREFIX + encodeURIComponent("1 Main St, Boston, MA"),
    );
  });
  it("omits city when empty", () => {
    expect(directionsUrl({ address: "1 Main St", city: "" })).toBe(MAPS_PREFIX + encodeURIComponent("1 Main St, MA"));
  });
  it("returns null without an address", () => {
    expect(directionsUrl({ address: null, city: "Boston" })).toBeNull();
    expect(directionsUrl({ address: "", city: "Boston" })).toBeNull();
  });
});

describe("isPublicNote", () => {
  it.each([
    [null, false],
    ["", false],
    ["   ", false],
    ["Seed entry — confirm with vendor", false],
    ["  seed ENTRY: placeholder", false],
    ["Program currently suspended", true],
    ["Reopens in spring", true],
  ] as const)("%j -> %s", (note, expected) => {
    expect(isPublicNote(note)).toBe(expected);
  });
});

describe("VendorDetail", () => {
  it("renders a Get directions link opening in a new tab when address exists", () => {
    const html = render(vendor({ address: "1 Main St" }));
    const encoded = encodeURIComponent("1 Main St, Boston, MA");
    expect(html).toContain(`href="${MAPS_PREFIX_HTML}${encoded}"`);
    expect(html).toMatch(/<a href="https:\/\/www\.google\.com\/maps\/dir\/[^"]*" target="_blank" rel="noopener noreferrer"/);
    expect(html).toContain("Get directions");
    expect(html).toContain("(opens in new tab)");
  });

  it("renders no directions link without an address", () => {
    const html = render(vendor({ address: null }));
    expect(html).not.toContain("Get directions");
    expect(html).not.toContain("google.com/maps");
  });

  it("hides seed-entry status notes but shows normal ones", () => {
    const seeded = render(vendor({ incentives: [inc({ status_note: "Seed entry — confirm before launch" })] }));
    expect(seeded).not.toMatch(/seed entry/i);
    const normal = render(vendor({ incentives: [inc({ status_note: "Reopens in spring" })] }));
    expect(normal).toContain("Reopens in spring");
  });

  it("links 'check with the vendor' to source_url when hours are missing", () => {
    const html = render(vendor({ hours: null, source_url: "https://example.org/v" }));
    expect(html).toContain("Not listed — ");
    expect(html).toMatch(
      /<a href="https:\/\/example\.org\/v" target="_blank" rel="noopener noreferrer" class="underline">check with the vendor<span class="sr-only"> \(opens in new tab\)<\/span><\/a>/,
    );
  });

  it("keeps plain 'check with the vendor' text without source_url, and shows hours when set", () => {
    const plain = render(vendor({ hours: null, source_url: null }));
    expect(plain).toContain("Not listed — check with the vendor");
    expect(plain).not.toContain("<a ");
    const withHours = render(vendor({ hours: "Sat 9–1", source_url: "https://example.org/v" }));
    expect(withHours).toContain("Sat 9–1");
    expect(withHours).not.toContain("check with the vendor");
  });

  it("incentive Source link opens in a new tab", () => {
    const html = render(vendor({ incentives: [inc({ source_url: "https://mass.gov/hip" })] }));
    expect(html).toMatch(
      /<a class="underline" href="https:\/\/mass\.gov\/hip" target="_blank" rel="noopener noreferrer">Source<span class="sr-only"> \(opens in new tab\)<\/span><\/a>/,
    );
  });

  it("header has no dangling separator or ', MA' when city is empty", () => {
    const html = render(vendor({ city: "", neighborhood: null }));
    const header = html.match(/<p class="text-gray-600">([^<]*)<\/p>/)?.[1];
    expect(header).toBe("Grocery store");
    expect(html).not.toContain(", MA");
    expect(html).not.toContain(" · ,");
  });

  it("header joins type, neighborhood and city", () => {
    const html = render(vendor({ city: "Boston", neighborhood: "Dorchester" }));
    expect(html).toContain('<p class="text-gray-600">Grocery store · Dorchester · Boston, MA</p>');
  });
});
