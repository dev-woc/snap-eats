import Link from "next/link";

export const metadata = { title: "Not found — snap-eats" };

export default function NotFound() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p>We couldn&apos;t find that page. It may have moved, or the link may be out of date.</p>
      <p>
        <Link href="/" className="inline-flex min-h-11 items-center font-medium text-green-800 underline">
          ← Back to all vendors
        </Link>
      </p>
    </div>
  );
}
