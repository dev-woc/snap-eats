import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VendorDetail } from "@/components/VendorDetail";
import { getDb } from "@/lib/db";
import { getVendor } from "@/lib/queries";
import { vendorMetadata } from "@/lib/vendor-meta";

export const dynamic = "force-dynamic";

const NOT_FOUND_META: Metadata = { title: "Vendor not found — snap-eats" };

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NOT_FOUND_META;
  const vendor = await getVendor(getDb(), Number(id));
  if (!vendor) return NOT_FOUND_META;
  return vendorMetadata(vendor);
}

export default async function VendorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const vendor = await getVendor(getDb(), Number(id));
  if (!vendor) notFound();
  return (
    <div className="space-y-4">
      <Link href="/" className="text-sm underline">← All vendors</Link>
      <VendorDetail vendor={vendor} />
    </div>
  );
}
