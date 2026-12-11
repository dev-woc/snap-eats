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
        <nav className="border-b border-gray-200 bg-white p-4">
          <Link href="/" className="font-bold text-green-800">snap-eats · Massachusetts</Link>
        </nav>
        <main className="mx-auto max-w-2xl p-4">{children}</main>
        <Footer />
        <RegisterSw />
      </body>
    </html>
  );
}
