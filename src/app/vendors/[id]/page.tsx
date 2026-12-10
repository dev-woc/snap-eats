import Link from "next/link";
import { notFound } from "next/navigation";
import { VendorDetail } from "@/components/VendorDetail";
import { getDb } from "@/lib/db";
import { getVendor } from "@/lib/queries";

export const dynamic = "force-dynamic";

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
