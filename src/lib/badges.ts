import type { IncentiveStatus, ProgramCode } from "./types";

/** Badge text is derived from the program code AND the status column — never hardcoded per vendor. */
export function incentiveLabel(code: ProgramCode, status: IncentiveStatus): string {
  if (status === "active") return code === "HIP" ? "HIP eligible" : "DUFB — active";
  if (status === "suspended") return `${code} — currently suspended, check back`;
  return `${code} — program ended`;
}
