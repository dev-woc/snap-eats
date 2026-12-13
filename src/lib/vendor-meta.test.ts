import { describe, expect, it } from "vitest";
import { vendorMetadata } from "./vendor-meta";
import type { VendorIncentive } from "./types";

const base = { name: "Copley Square Market", vendor_type: "farmers_market" as const, neighborhood: "Back Bay", city: "Boston" };

describe("vendorMetadata", () => {
  it("title contains vendor name", () => {
    const m = vendorMetadata({ ...base, incentives: [] });
    expect(m.title).toBe("Copley Square Market — snap-eats");
    expect(m.description).toContain("Farmers market · Back Bay · Boston, MA");
    expect(m.description).toContain("Accepts SNAP/EBT");
  });
  it("lists program codes and skips missing city", () => {
    const m = vendorMetadata({
      ...base,
      neighborhood: null,
      city: "",
      incentives: [{ code: "HIP" } as VendorIncentive],
    });
    expect(m.description).toBe("Farmers market. Programs: HIP.");
    expect(m.description).not.toContain(", MA");
  });
});
