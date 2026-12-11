import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-gray-200 p-4 text-sm text-gray-600">
      <p>
        This app does not process EBT payments and never collects EBT card numbers, PINs or case numbers. Not a
        delivery service. Massachusetts
        only. Incentive details can change — confirm with the vendor.
      </p>
      <p className="mt-1">
        <Link className="underline" href="/about">About / how it works</Link> ·{" "}
        <Link className="underline" href="/signup">Email sign-up</Link>
      </p>
    </footer>
  );
}
