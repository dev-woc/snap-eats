import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { parseVendorFilters } from "@/lib/filters";
import { listVendors } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const parsed = parseVendorFilters(new URL(req.url).searchParams);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const vendors = await listVendors(getDb(), parsed.filters);
  return NextResponse.json({ vendors });
}
