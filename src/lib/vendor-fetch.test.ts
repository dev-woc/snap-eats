import { describe, expect, it } from "vitest";
import { VENDORS_LOAD_ERROR } from "./home-filters";
import { fetchVendors } from "./vendor-fetch";
import type { Vendor } from "./types";

const v = (id: number, name: string) => ({ id, name }) as unknown as Vendor;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

/** A fetch stub that resolves after `delayMs` unless the signal aborts first. */
function delayedFetch(routes: Record<string, { delayMs: number; body: unknown }>): typeof fetch {
  return ((input: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      const url = String(input);
      const route = routes[url];
      if (!route) return reject(new TypeError(`no route for ${url}`));
      const signal = init?.signal;
      const t = setTimeout(() => resolve(jsonResponse(route.body)), route.delayMs);
      signal?.addEventListener("abort", () => {
        clearTimeout(t);
        reject(new DOMException("The operation was aborted.", "AbortError"));
      });
    })) as typeof fetch;
}

describe("fetchVendors", () => {
  it("returns the vendors array on success and builds the URL", async () => {
    let seen = "";
    const f = (async (input: RequestInfo | URL) => {
      seen = String(input);
      return jsonResponse({ vendors: [v(1, "Ashmont")] });
    }) as typeof fetch;
    await expect(fetchVendors("program=HIP", undefined, f)).resolves.toEqual([v(1, "Ashmont")]);
    expect(seen).toBe("/api/vendors?program=HIP");
  });

  it("a 500 with an HTML body throws exactly the friendly message", async () => {
    const f = (async () => new Response("<html>err</html>", { status: 500 })) as typeof fetch;
    const err = await fetchVendors("", undefined, f).catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toBe(VENDORS_LOAD_ERROR);
    expect((err as Error).message).not.toMatch(/Unexpected token|JSON/);
  });

  it("a 200 with an unparseable body throws the friendly message", async () => {
    const f = (async () => new Response("<html>oops</html>", { status: 200 })) as typeof fetch;
    const err = (await fetchVendors("", undefined, f).catch((e: Error) => e)) as Error;
    expect(err.message).toBe(VENDORS_LOAD_ERROR);
    expect(err.message).not.toMatch(/Unexpected token|JSON/);
  });

  it("a 400 with a JSON error body does not leak the server text", async () => {
    const f = (async () => jsonResponse({ error: "program must be HIP, DUFB or none" }, 400)) as typeof fetch;
    await expect(fetchVendors("program=x", undefined, f)).rejects.toThrow(new Error(VENDORS_LOAD_ERROR));
  });

  it("a body without a vendors array throws the friendly message", async () => {
    const f = (async () => jsonResponse({ nope: true })) as typeof fetch;
    await expect(fetchVendors("", undefined, f)).rejects.toThrow(new Error(VENDORS_LOAD_ERROR));
  });

  it("a network error gives the same friendly message", async () => {
    const f = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    const err = (await fetchVendors("", undefined, f).catch((e: Error) => e)) as Error;
    expect(err.message).toBe(VENDORS_LOAD_ERROR);
  });

  it("propagates abort as an AbortError", async () => {
    const f = delayedFetch({ "/api/vendors?program=HIP": { delayMs: 200, body: { vendors: [] } } });
    const controller = new AbortController();
    const p = fetchVendors("program=HIP", controller.signal, f);
    controller.abort();
    const err = (await p.catch((e: Error) => e)) as Error;
    expect(err.name).toBe("AbortError");
    expect(err.message).not.toBe(VENDORS_LOAD_ERROR);
  });

  it("race: with abort-previous, a slow first response never overwrites a fast second one", async () => {
    const first = [v(1, "HIP A"), v(2, "HIP B"), v(3, "HIP C")];
    const second = [v(2, "HIP B")];
    const f = delayedFetch({
      "/api/vendors?program=HIP": { delayMs: 200, body: { vendors: first } },
      "/api/vendors?program=HIP&vendorType=farm_stand": { delayMs: 0, body: { vendors: second } },
    });

    // Mirrors HomeClient's effect: one controller per query, abort the previous on change,
    // tag each result with its query, ignore AbortError.
    let state: { query: string; vendors: Vendor[] } | null = null;
    let controller: AbortController | null = null;
    const run = (query: string) => {
      controller?.abort();
      const c = new AbortController();
      controller = c;
      return fetchVendors(query, c.signal, f).then(
        (vendors) => {
          if (!c.signal.aborted) state = { query, vendors };
        },
        (e: Error) => {
          if (e.name !== "AbortError") throw e;
        },
      );
    };

    const p1 = run("program=HIP");
    const p2 = run("program=HIP&vendorType=farm_stand");
    await Promise.all([p1, p2]);
    await new Promise((r) => setTimeout(r, 250));

    expect(state).toEqual({ query: "program=HIP&vendorType=farm_stand", vendors: second });
  });
});
