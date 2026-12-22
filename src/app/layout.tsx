import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { RegisterSw } from "@/components/RegisterSw";

export const metadata: Metadata = {
  title: "snap-eats — Massachusetts healthy incentive finder",
  description:
    "Find Massachusetts healthy-food incentives (HIP, DUFB) and vendors that deliver or come to you, like mobile markets and CSA farm shares. No EBT payments.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#15803d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <nav className="border-b border-gray-200 bg-white p-4">
          <Link href="/" className="font-bold text-green-800">snap-eats · Massachusetts</Link>
        </nav>
        <main id="main" tabIndex={-1} className="mx-auto max-w-2xl p-4 outline-none">{children}</main>
        <Footer />
        <RegisterSw />
      </body>
    </html>
  );
}
