"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { VendorCard } from "@/components/VendorCard";
import { GEO_UNSUPPORTED, geoErrorMessage, isGeolocationSupported } from "@/lib/geolocation";
import { type HomeFilters, homeFiltersToQuery, resultsSummary, VENDORS_LOAD_ERROR } from "@/lib/home-filters";
import type { Vendor } from "@/lib/types";
import { fetchVendors } from "@/lib/vendor-fetch";
import { buildVendorQuery, DEFAULT_NEARBY_RADIUS_KM, RADIUS_OPTIONS_KM } from "@/lib/vendor-query";

export interface HomeClientProps {
  /** Filters read from the URL by the server page. */
  initialFilters: HomeFilters;
  cities: string[];
  /** Server-rendered vendors for `initialFilters` (no location). */
  vendors: Vendor[];
  /** True when the URL contained filters that were rejected and ignored. */
  invalidFilters: boolean;
}

/** Result of the most recent completed location fetch, tagged with the query it answers. */
interface LocationResult {
  query: string;
  vendors: Vendor[] | null;
  error: boolean;
}

type Coords = { lat: number; lng: number };

function sameFilters(a: HomeFilters, b: HomeFilters): boolean {
  return a.city === b.city && a.program === b.program && a.vendorType === b.vendorType;
}

export function HomeClient({ initialFilters, cities, vendors: serverVendors, invalidFilters }: HomeClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Local copy of the URL filters so select changes show instantly. When the server page
  // re-renders with different filters (e.g. Back/Forward), resync during render.
  const [filters, setFilters] = useState<HomeFilters>(initialFilters);
  const [prevInitial, setPrevInitial] = useState<HomeFilters>(initialFilters);
  if (!sameFilters(prevInitial, initialFilters)) {
    setPrevInitial(initialFilters);
    setFilters(initialFilters);
  }

  // Location mode is client-only: coords never go into the URL.
  const [coords, setCoords] = useState<Coords | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(DEFAULT_NEARBY_RADIUS_KM);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [locationResult, setLocationResult] = useState<LocationResult | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const locationQuery = coords ? buildVendorQuery({ ...filters, coords, radiusKm }) : null;
  // Only show results that answer the *current* location query; otherwise we're loading.
  const current = locationQuery !== null && locationResult?.query === locationQuery ? locationResult : null;

  useEffect(() => {
    if (locationQuery === null) return;
    // One controller per request; aborting on query change means a slow, stale
    // response can never overwrite a newer one.
    const controller = new AbortController();
    fetchVendors(locationQuery, controller.signal).then(
      (vendors) => {
        if (!controller.signal.aborted) setLocationResult({ query: locationQuery, vendors, error: false });
      },
      (e: unknown) => {
        if (controller.signal.aborted || (e instanceof Error && e.name === "AbortError")) return;
        setLocationResult({ query: locationQuery, vendors: null, error: true });
      },
    );
    return () => controller.abort();
  }, [locationQuery, retryKey]);

  const updateFilter = (key: keyof HomeFilters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    const q = homeFiltersToQuery(next);
    startTransition(() => {
      router.replace(q ? `?${q}` : "/", { scroll: false });
    });
  };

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
    setLocationResult(null);
  };

  const retry = () => {
    // Drop the error so "Loading…" shows while the retry is in flight.
    setLocationResult(null);
    setRetryKey((k) => k + 1);
  };

  // The list to render: client location results while coords are set, else the server list.
  const list: Vendor[] | null = coords ? (current?.vendors ?? null) : serverVendors;
  const locationError = coords !== null && current?.error === true;
  const locationLoading = coords !== null && current === null;
  const listBusy = !coords && isPending;

  // Keep a valid URL city selectable even if it's missing from the cities list.
  const cityOptions = filters.city && !cities.includes(filters.city) ? [filters.city, ...cities] : cities;

  return (
    <div className="space-y-4">
      {invalidFilters && (
        <p role="note" className="text-sm text-amber-800">
          Some filters weren&apos;t recognised, so they were ignored.
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-end">
        <label className="grid gap-1 text-sm">
          <span className="block text-sm">City</span>
          <select
            className="block w-full min-h-11 px-3 py-2 rounded border sm:w-auto"
            value={filters.city}
            onChange={(e) => updateFilter("city", e.target.value)}
          >
            <option value="">All MA</option>
            {cityOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="block text-sm">Program</span>
          <select
            className="block w-full min-h-11 px-3 py-2 rounded border sm:w-auto"
            value={filters.program}
            onChange={(e) => updateFilter("program", e.target.value)}
          >
            <option value="">All</option>
            <option value="HIP">HIP</option>
            <option value="DUFB">DUFB (suspended)</option>
            <option value="none">SNAP only (no incentive)</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="block text-sm">Type</span>
          <select
            className="block w-full min-h-11 px-3 py-2 rounded border sm:w-auto"
            value={filters.vendorType}
            onChange={(e) => updateFilter("vendorType", e.target.value)}
          >
            <option value="">All</option>
            <option value="farmers_market">Farmers market</option>
            <option value="farm_stand">Farm stand</option>
            <option value="mobile_market">Mobile market</option>
            <option value="csa">CSA</option>
            <option value="grocery_store">Grocery store</option>
          </select>
        </label>
        {coords && (
          <label className="grid gap-1 text-sm">
            <span className="block text-sm">Radius</span>
            <select
              className="block w-full min-h-11 px-3 py-2 rounded border sm:w-auto"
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
          className="min-h-11 w-full rounded bg-green-700 px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {locating ? "Locating…" : coords ? "Update location" : "Use my location"}
        </button>
      </div>
      {coords && (
        <div role="status" className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">
          Showing vendors within {radiusKm} km of you ·{" "}
          <button type="button" onClick={clearLocation} className="inline-flex min-h-11 items-center font-medium underline">
            Clear location
          </button>
        </div>
      )}
      {geoError && <p role="alert" className="text-sm text-red-700">{geoError}</p>}
      {locationError && (
        <div className="space-y-2">
          <p role="alert" className="text-red-700">{VENDORS_LOAD_ERROR}</p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex min-h-11 items-center rounded border border-green-700 px-3 py-1 text-sm font-medium text-green-800"
          >
            Try again
          </button>
        </div>
      )}
      {locationLoading && <p>Loading…</p>}
      {list && (
        <>
          <p aria-live="polite" role="status" className="text-sm text-gray-700">
            {resultsSummary(list.length)}
          </p>
          <ul
            className={`space-y-3 transition-opacity ${listBusy ? "opacity-60" : ""}`}
            aria-busy={listBusy}
          >
            {list.map((v) => (
              <VendorCard key={v.id} vendor={v} />
            ))}
          </ul>
          {/* Server-mode empty copy is the results summary above ("No vendors match these filters"). */}
          {list.length === 0 && coords && (
            <p>
              No vendors within {radiusKm} km. Try clearing your location or picking a city.{" "}
              <button type="button" onClick={clearLocation} className="inline-flex min-h-11 items-center font-medium text-green-800 underline">
                Clear location
              </button>
            </p>
          )}
        </>
      )}
    </div>
  );
}
