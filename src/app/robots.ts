import type { MetadataRoute } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://nexora-9qjy.onrender.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/tools", "/templates", "/pricing", "/help", "/legal/"],
        disallow: [
          "/api/",
          "/studio/",
          "/jobs",
          "/tasks",
          "/profile",
          "/account",
          "/credits",
          "/characters",
          "/cases",
          "/workflows",
          "/chat",
          "/sign-in",
          "/auth/",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
