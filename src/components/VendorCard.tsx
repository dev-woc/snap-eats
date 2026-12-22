import Link from "next/link";
import { ProgramBadge, SnapAcceptedBadge } from "./ProgramBadge";
import { VENDOR_TYPE_LABELS, type Vendor } from "@/lib/types";
import { formatDistanceKm } from "@/lib/vendor-query";

export function VendorCard({ vendor }: { vendor: Vendor }) {
  // The API may send distance_km as a numeric string (Postgres numeric); formatDistanceKm handles both.
  const distance = formatDistanceKm(vendor.distance_km as number | string | null);
  return (
    <li className="rounded-lg border border-gray-200 bg-white">
      <Link href={`/vendors/${vendor.id}`} className="block min-h-11 p-4">
        <span className="text-lg font-semibold text-blue-800 underline">{vendor.name}</span>
        <p className="text-sm text-gray-600">
          {VENDOR_TYPE_LABELS[vendor.vendor_type]}
          {vendor.neighborhood ? ` · ${vendor.neighborhood}` : ""}
          {vendor.address ? ` · ${vendor.address}` : ""}
          {vendor.city ? ` · ${vendor.city}` : ""}
          {distance ? ` · ${distance}` : ""}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {vendor.incentives.map((i) => (
            <ProgramBadge key={i.code} code={i.code} status={i.status} />
          ))}
          {vendor.incentives.length === 0 && vendor.accepts_snap && <SnapAcceptedBadge />}
        </div>
      </Link>
    </li>
  );
}
