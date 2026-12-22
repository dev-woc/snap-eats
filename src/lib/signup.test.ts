import { describe, expect, it } from "vitest";
import { signup, SIGNUP_GENERIC_ERROR_MESSAGE, SIGNUP_NETWORK_ERROR_MESSAGE } from "./signup";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("signup", () => {
  it("returns ok on a successful response and posts the email", async () => {
    let seenUrl = "";
    let seenBody = "";
    const f = (async (input: RequestInfo | URL, init?: RequestInit) => {
      seenUrl = String(input);
      seenBody = String(init?.body);
      return jsonResponse({ ok: true }, 201);
    }) as typeof fetch;
    await expect(signup("a@example.com", f)).resolves.toEqual({ ok: true });
    expect(seenUrl).toBe("/api/account");
    expect(seenBody).toBe(JSON.stringify({ email: "a@example.com" }));
  });

  it("surfaces the API's own error message on a 409 duplicate", async () => {
    const f = (async () => jsonResponse({ error: "Email already registered" }, 409)) as typeof fetch;
    await expect(signup("a@example.com", f)).resolves.toEqual({
      ok: false,
      message: "Email already registered",
    });
  });

  it("falls back to a generic message when the error body isn't valid JSON", async () => {
    const f = (async () => new Response("<html>oops</html>", { status: 500 })) as typeof fetch;
    await expect(signup("a@example.com", f)).resolves.toEqual({
      ok: false,
      message: SIGNUP_GENERIC_ERROR_MESSAGE,
    });
  });

  it("returns a friendly network message when fetch itself rejects", async () => {
    const f = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    await expect(signup("a@example.com", f)).resolves.toEqual({
      ok: false,
      message: SIGNUP_NETWORK_ERROR_MESSAGE,
    });
  });
});
