import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NEXORA — Image & Video Studio",
    short_name: "NEXORA",
    description:
      "Cloud image and video creation studio. Real model inference, auditable jobs, private libraries and transparent credit accounting.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0913",
    theme_color: "#0a0913",
    categories: ["graphics", "productivity", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
