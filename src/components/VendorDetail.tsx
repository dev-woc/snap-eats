import { ProgramBadge, SnapAcceptedBadge } from "./ProgramBadge";
import { StatusBadge } from "./StatusBadge";
import { VENDOR_TYPE_LABELS, type Vendor } from "@/lib/types";

const REDEEM: Record<string, string> = {
  HIP: "Pay with your EBT card at the vendor. If you have at least $0.01 of SNAP balance left, HIP money is added back to your EBT card automatically — nothing to sign up for.",
  DUFB: "When the program is running: shop at this store and the discount is applied at checkout. The program is not running right now.",
};

/** Internal/placeholder notes (e.g. "Seed entry — confirm ...") must never be shown to the public. */
export function isPublicNote(note: string | null): boolean {
  if (note == null || note.trim() === "") return false;
  return !/^\s*seed entry/i.test(note);
}

// Google Maps URLs, directions action format:
// https://developers.google.com/maps/documentation/urls/get-started
export function directionsUrl(vendor: Pick<Vendor, "address" | "city">): string | null {
  const { address, city } = vendor;
  if (!address) return null;
  const destination = city ? `${address}, ${city}, MA` : `${address}, MA`;
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination);
}

const NewTabHint = () => <span className="sr-only"> (opens in new tab)</span>;

export function VendorDetail({ vendor }: { vendor: Vendor }) {
  const headerParts = [
    VENDOR_TYPE_LABELS[vendor.vendor_type],
    vendor.neighborhood,
    vendor.city ? `${vendor.city}, MA` : null,
  ].filter((p): p is string => Boolean(p));
  const directions = directionsUrl(vendor);

  return (
    <article className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{vendor.name}</h1>
        <p className="text-gray-600">{headerParts.join(" · ")}</p>
        {vendor.address && <p>{vendor.address}</p>}
        {directions && (
          <p>
            <a href={directions} target="_blank" rel="noopener noreferrer" className="underline">
              Get directions
              <NewTabHint />
            </a>
          </p>
        )}
        <p>
          Hours:{" "}
          {vendor.hours ?? (
            vendor.source_url ? (
              <>
                Not listed —{" "}
                <a href={vendor.source_url} target="_blank" rel="noopener noreferrer" className="underline">
                  check with the vendor
                  <NewTabHint />
                </a>
              </>
            ) : (
              "Not listed — check with the vendor"
            )
          )}
        </p>
      </header>
      {vendor.incentives.length === 0 && vendor.accepts_snap && (
        <section>
          <SnapAcceptedBadge />
          <p className="mt-2 text-sm">Accepts SNAP/EBT. No bonus incentive program is on record for this vendor.</p>
        </section>
      )}
      {vendor.incentives.map((i) => (
        <section key={i.code} className="rounded-lg border border-gray-200 bg-white p-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <ProgramBadge code={i.code} status={i.status} />
            <StatusBadge status={i.status} />
          </div>
          <h2 className="font-semibold">{i.name}</h2>
          {i.status === "active" ? (
            <p>{i.benefit_text}</p>
          ) : (
            <p className="font-medium">
              This program is {i.status === "suspended" ? "currently suspended" : "no longer running"}. The discount is
              not available today.
            </p>
          )}
          {isPublicNote(i.status_note) && <p className="text-sm">{i.status_note}</p>}
          <h3 className="text-sm font-semibold">How to redeem</h3>
          <p className="text-sm">{REDEEM[i.code]}</p>
          <p className="text-xs text-gray-600">
            Funding: {i.funding_source}. Last verified:{" "}
            <time dateTime={i.last_verified_at}>{String(i.last_verified_at).slice(0, 10)}</time>
            {i.source_url && (
              <>
                {" "}
                ·{" "}
                <a className="underline" href={i.source_url} target="_blank" rel="noopener noreferrer">
                  Source
                  <NewTabHint />
                </a>
              </>
            )}
          </p>
        </section>
      ))}
    </article>
  );
}
