"use client";
import { useEffect, useState } from "react";
import { VendorCard } from "@/components/VendorCard";
import type { Vendor } from "@/lib/types";
import { GEO_UNSUPPORTED, geoErrorMessage, isGeolocationSupported } from "@/lib/geolocation";
import { buildVendorQuery, DEFAULT_NEARBY_RADIUS_KM, RADIUS_OPTIONS_KM } from "@/lib/vendor-query";

/** Result of the most recent completed vendors fetch, tagged with the query it answers. */
interface VendorsResult {
  query: string;
  vendors: Vendor[] | null;
  error: string | null;
}

export default function Home() {
  const [program, setProgram] = useState("");
  const [vendorType, setVendorType] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(DEFAULT_NEARBY_RADIUS_KM);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const [result, setResult] = useState<VendorsResult | null>(null);

  // The query string is the fetch key. Without coords it omits radiusKm, so changing
  // the radius with no location active does not trigger a refetch.
  const query = buildVendorQuery({ program, vendorType, city, coords, radiusKm });
  // Only show results that answer the *current* query; anything else means we're (re)loading.
  const current = result?.query === query ? result : null;
  const vendors = current?.vendors ?? null;
  const error = current?.error ?? null;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/cities")
      .then((r) => (r.ok ? r.json() : { cities: [] }))
      .then((d) => {
        if (!cancelled && Array.isArray(d.cities)) setCities(d.cities);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    // Abort the in-flight request when the query changes so a slow, stale response
    // can never overwrite a newer one.
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`/api/vendors?${query}`, { signal: controller.signal });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.error ?? "Request failed");
        if (controller.signal.aborted) return;
        setResult({ query, vendors: Array.isArray(body?.vendors) ? body.vendors : [], error: null });
      } catch (e) {
        if (controller.signal.aborted || (e instanceof Error && e.name === "AbortError")) return;
        setResult({ query, vendors: null, error: e instanceof Error ? e.message : "Could not load vendors" });
      }
    })();
    return () => controller.abort();
  }, [query]);

  const locate = () => {
    if (typeof navigator === "undefined" || !isGeolocationSupported(navigator)) {
      setGeoError(GEO_UNSUPPORTED);
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoError(null);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setGeoError(geoErrorMessage(err));
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  };

  const clearLocation = () => {
    setCoords(null);
    setGeoError(null);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Find healthy-food incentives in Massachusetts — including ones that come to you</h1>
      <p className="text-sm text-gray-700">
        Looking for options that come to you? Filter by the Mobile market or CSA vendor types below.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm">
          City
          <select className="ml-1 rounded border p-1" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="">All MA</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Program
          <select className="ml-1 rounded border p-1" value={program} onChange={(e) => setProgram(e.target.value)}>
            <option value="">All</option>
            <option value="HIP">HIP</option>
            <option value="DUFB">DUFB (suspended)</option>
            <option value="none">SNAP only (no incentive)</option>
          </select>
        </label>
        <label className="text-sm">
          Type
          <select className="ml-1 rounded border p-1" value={vendorType} onChange={(e) => setVendorType(e.target.value)}>
            <option value="">All</option>
            <option value="farmers_market">Farmers market</option>
            <option value="farm_stand">Farm stand</option>
            <option value="mobile_market">Mobile market</option>
            <option value="csa">CSA</option>
            <option value="grocery_store">Grocery store</option>
          </select>
        </label>
        {coords && (
          <label className="text-sm">
            Radius
            <select
              className="ml-1 rounded border p-1"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
            >
              {RADIUS_OPTIONS_KM.map((r) => (
                <option key={r} value={r}>{r} km</option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          aria-busy={locating}
          className="rounded bg-green-700 px-3 py-1 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {locating ? "Locating…" : coords ? "Update location" : "Use my location"}
        </button>
      </div>
      {coords && (
        <div role="status" className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">
          Showing vendors within {radiusKm} km of you ·{" "}
          <button type="button" onClick={clearLocation} className="font-medium underline">
            Clear location
          </button>
        </div>
      )}
      {geoError && <p role="alert" className="text-sm text-red-700">{geoError}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {vendors === null && !error && <p>Loading…</p>}
      {vendors && vendors.length === 0 &&
        (coords ? (
          <p>
            No vendors within {radiusKm} km. Try clearing your location or picking a city.{" "}
            <button type="button" onClick={clearLocation} className="font-medium text-green-800 underline">
              Clear location
            </button>
          </p>
        ) : (
          <p>No vendors match these filters.</p>
        ))}
      <ul className="space-y-3">{vendors?.map((v) => <VendorCard key={v.id} vendor={v} />)}</ul>
    </div>
  );
}
