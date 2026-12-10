import type { IncentiveStatus } from "@/lib/types";

const STYLES: Record<IncentiveStatus, string> = {
  active: "bg-green-100 text-green-900 border-green-300",
  suspended: "bg-amber-50 text-amber-900 border-amber-400 border-dashed",
  ended: "bg-gray-100 text-gray-600 border-gray-300",
};
const TEXT: Record<IncentiveStatus, string> = {
  active: "Active",
  suspended: "Currently suspended",
  ended: "Ended",
};

export function StatusBadge({ status }: { status: IncentiveStatus }) {
  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}>
      {TEXT[status]}
    </span>
  );
}
