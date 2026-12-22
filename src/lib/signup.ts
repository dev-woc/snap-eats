// Client-side POST for /api/account that never throws and never leaks raw/parser text.
export type SignupResult = { ok: true } | { ok: false; message: string };

export const SIGNUP_NETWORK_ERROR_MESSAGE =
  "We couldn't reach the server. Check your connection and try again.";
export const SIGNUP_GENERIC_ERROR_MESSAGE = "Something went wrong.";

/**
 * Submit an email to POST /api/account. Returns `{ ok: true }` on success (201), or
 * `{ ok: false, message }` where `message` is the API's own `error` string when present
 * (e.g. "Email already registered" on 409), falling back to a generic message if the
 * error body isn't valid JSON, and to a friendly network message if `fetch` itself
 * rejects (network failure/abort). Never throws.
 */
export async function signup(email: string, fetchImpl: typeof fetch = fetch): Promise<SignupResult> {
  let res: Response;
  try {
    res = await fetchImpl("/api/account", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
  } catch {
    return { ok: false, message: SIGNUP_NETWORK_ERROR_MESSAGE };
  }
  if (res.ok) return { ok: true };
  const data = (await res.json().catch(() => null)) as { error?: unknown } | null;
  const message = data && typeof data.error === "string" ? data.error : SIGNUP_GENERIC_ERROR_MESSAGE;
  return { ok: false, message };
}
