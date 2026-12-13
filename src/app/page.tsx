import { HomeClient } from "@/components/HomeClient";
import { getDb } from "@/lib/db";
import { parseVendorFilters } from "@/lib/filters";
import { readHomeFilters } from "@/lib/home-filters";
import { listCities, listVendors } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { invalid, ...initialFilters } = readHomeFilters(await searchParams);
  // readHomeFilters already dropped anything parseVendorFilters rejects, so this always parses.
  const parsed = parseVendorFilters(initialFilters);
  if (!parsed.ok) throw new Error("Unexpected invalid home filters");

  const db = getDb();
  const [vendors, cities] = await Promise.all([
    // A listVendors failure propagates to app/error.tsx.
    listVendors(db, parsed.filters),
    listCities(db).catch(() => [] as string[]),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Find healthy-food incentives in Massachusetts — including ones that come to you</h1>
      <p className="text-sm text-gray-700">
        Looking for options that come to you? Filter by the Mobile market or CSA vendor types below.
      </p>
      <HomeClient initialFilters={initialFilters} cities={cities} vendors={vendors} invalidFilters={invalid} />
    </div>
  );
}
