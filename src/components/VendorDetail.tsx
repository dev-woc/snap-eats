import { ProgramBadge, SnapAcceptedBadge } from "./ProgramBadge";
import { StatusBadge } from "./StatusBadge";
import { VENDOR_TYPE_LABELS, type Vendor } from "@/lib/types";

const REDEEM: Record<string, string> = {
  HIP: "Pay with your EBT card at the vendor. If you have at least $0.01 of SNAP balance left, HIP money is added back to your EBT card automatically — nothing to sign up for.",
  DUFB: "When the program is running: shop at this store and the discount is applied at checkout. The program is not running right now.",
};

export function VendorDetail({ vendor }: { vendor: Vendor }) {
  return (
    <article className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{vendor.name}</h1>
        <p className="text-gray-600">
          {VENDOR_TYPE_LABELS[vendor.vendor_type]}
          {vendor.neighborhood ? ` · ${vendor.neighborhood}` : ""} · {vendor.city}, MA
        </p>
        {vendor.address && <p>{vendor.address}</p>}
        <p>Hours: {vendor.hours ?? "Not listed — check with the vendor"}</p>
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
          {i.status_note && <p className="text-sm">{i.status_note}</p>}
          <h3 className="text-sm font-semibold">How to redeem</h3>
          <p className="text-sm">{REDEEM[i.code]}</p>
          <p className="text-xs text-gray-600">
            Funding: {i.funding_source}. Last verified:{" "}
            <time dateTime={i.last_verified_at}>{String(i.last_verified_at).slice(0, 10)}</time>
            {i.source_url && (
              <>
                {" "}
                · <a className="underline" href={i.source_url}>Source</a>
              </>
            )}
          </p>
        </section>
      ))}
    </article>
  );
}
