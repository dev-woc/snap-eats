import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "snap-eats — Massachusetts healthy incentive finder",
    short_name: "snap-eats",
    description:
      "Find Massachusetts healthy-food incentives (HIP, DUFB) and vendors that deliver or come to you, like mobile markets and CSA farm shares.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8faf8",
    theme_color: "#15803d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
