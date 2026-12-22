"use client";
import { useEffect } from "react";
import Link from "next/link";
import { VENDORS_LOAD_ERROR } from "@/lib/home-filters";

// Next 16.5 error boundary props: `retry` (stable since v16.3, formerly `unstable_retry`)
// re-fetches and re-renders the segment's server content; `reset` only clears error state.
// See node_modules/next/dist/docs/app/api-reference/file-conventions/error.md.
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") console.error(error);
  }, [error]);

  // Never render the error's message: it may contain server or parser text.
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p role="alert" className="text-red-700">{VENDORS_LOAD_ERROR}</p>
      <button
        type="button"
        onClick={() => retry()}
        className="min-h-11 rounded bg-green-700 px-3 py-2 text-sm text-white"
      >
        Try again
      </button>
      <p>
        <Link href="/" className="inline-flex min-h-11 items-center font-medium text-green-800 underline">
          ← Back to all vendors
        </Link>
      </p>
    </div>
  );
}
