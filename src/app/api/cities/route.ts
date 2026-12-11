import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { listCities } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const cities = await listCities(getDb());
  return NextResponse.json({ cities });
}
