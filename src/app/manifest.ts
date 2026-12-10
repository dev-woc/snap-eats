import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "snap-eats — Boston SNAP incentive finder",
    short_name: "snap-eats",
    description: "Find Boston vendors with SNAP healthy-food incentives.",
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
