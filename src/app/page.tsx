"use client";
import { useCallback, useEffect, useState } from "react";
import { VendorCard } from "@/components/VendorCard";
import type { Vendor } from "@/lib/types";

export default function Home() {
  const [program, setProgram] = useState("");
  const [vendorType, setVendorType] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [city, setCity] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const [vendors, setVendors] = useState<Vendor[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const q = new URLSearchParams();
    if (program) q.set("program", program);
    if (vendorType) q.set("vendorType", vendorType);
    if (city) q.set("city", city);
    if (coords) {
      q.set("lat", String(coords.lat));
      q.set("lng", String(coords.lng));
      q.set("radiusKm", "10");
    }
    try {
      const res = await fetch(`/api/vendors?${q}`);
      if (!res.ok) throw new Error((await res.json()).error ?? "Request failed");
      setVendors((await res.json()).vendors);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load vendors");
    }
  }, [program, vendorType, city, coords]);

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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setError("Could not get your location."),
    );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Find healthy-food incentives in Massachusetts — including ones that come to you</h1>
      <p className="text-sm text-gray-700">
        Looking for options that come to you? Filter by the Mobile market or CSA vendor types below.
      </p>
      <div className="flex flex-wrap gap-2">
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
        <button type="button" onClick={locate} className="rounded bg-green-700 px-3 py-1 text-sm text-white">
          Use my location
        </button>
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {vendors === null && !error && <p>Loading…</p>}
      {vendors && vendors.length === 0 && <p>No vendors match these filters.</p>}
      <ul className="space-y-3">{vendors?.map((v) => <VendorCard key={v.id} vendor={v} />)}</ul>
    </div>
  );
}
