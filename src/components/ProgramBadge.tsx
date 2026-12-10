import { incentiveLabel } from "@/lib/badges";
import type { IncentiveStatus, ProgramCode } from "@/lib/types";

export function ProgramBadge({ code, status }: { code: ProgramCode; status: IncentiveStatus }) {
  const style =
    status === "active"
      ? "bg-green-600 text-white border-green-700"
      : "bg-amber-50 text-amber-900 border-amber-400 border-dashed";
  return (
    <span data-testid={`badge-${code}`} className={`inline-block rounded-full border px-3 py-1 text-sm font-semibold ${style}`}>
      {incentiveLabel(code, status)}
    </span>
  );
}

/** Plain SNAP acceptance: deliberately muted/outlined so it never looks like an incentive. */
export function SnapAcceptedBadge() {
  return (
    <span data-testid="badge-snap" className="inline-block rounded border border-gray-400 px-2 py-0.5 text-xs text-gray-700">
      Accepts SNAP/EBT (no bonus program)
    </span>
  );
}
