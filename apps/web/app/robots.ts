import type { MetadataRoute } from "next";

// Phase 26 Week 1 P0: ship a real robots.txt to aigarth.cloud.
// Disallow /api, /dashboard, and admin paths. Allow everything else.
// Reference the sitemap so crawlers find it.
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://aigarth.cloud";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/dashboard/", "/v1/internal/", "/admin/", "/_next/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
