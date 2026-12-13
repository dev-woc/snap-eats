// Client-side fetch for GET /api/vendors that never leaks server or parser text to users.
import type { Vendor } from "./types";
import { VENDORS_LOAD_ERROR } from "./home-filters";

function isAbortError(e: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  return typeof e === "object" && e !== null && (e as { name?: unknown }).name === "AbortError";
}

function abortError(): Error {
  const e = new Error("The operation was aborted.");
  e.name = "AbortError";
  return e;
}

/**
 * Fetch vendors for `query` (no leading `?`). Any failure (network, non-OK status,
 * unparseable body, missing `vendors` array) throws an Error whose message is exactly
 * VENDORS_LOAD_ERROR. Aborts propagate as an `AbortError` so callers can ignore them.
 */
export async function fetchVendors(
  query: string,
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<Vendor[]> {
  let res: Response;
  try {
    res = await fetchImpl(`/api/vendors${query ? `?${query}` : ""}`, { signal });
  } catch (e) {
    if (isAbortError(e, signal)) throw abortError();
    throw new Error(VENDORS_LOAD_ERROR);
  }
  if (!res.ok) throw new Error(VENDORS_LOAD_ERROR);
  let body: unknown;
  try {
    body = await res.json();
  } catch (e) {
    if (isAbortError(e, signal)) throw abortError();
    throw new Error(VENDORS_LOAD_ERROR);
  }
  if (signal?.aborted) throw abortError();
  const vendors = (body as { vendors?: unknown } | null)?.vendors;
  if (!Array.isArray(vendors)) throw new Error(VENDORS_LOAD_ERROR);
  return vendors as Vendor[];
}
