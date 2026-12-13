import { VENDOR_TYPE_LABELS, type Vendor } from "@/lib/types";

export function vendorMetadata(
  vendor: Pick<Vendor, "name" | "vendor_type" | "neighborhood" | "city" | "incentives">,
): { title: string; description: string } {
  const place = [VENDOR_TYPE_LABELS[vendor.vendor_type], vendor.neighborhood, vendor.city ? `${vendor.city}, MA` : null]
    .filter(Boolean)
    .join(" · ");
  const programs = vendor.incentives.length
    ? `Programs: ${vendor.incentives.map((i) => i.code).join(", ")}`
    : "Accepts SNAP/EBT";
  return {
    title: `${vendor.name} — snap-eats`,
    description: `${place}. ${programs}.`,
  };
}
