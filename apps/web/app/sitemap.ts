import type { MetadataRoute } from "next";

// Phase 26 Week 1 P0: ship a real sitemap.xml to aigarth.cloud.
//
// Static marketing routes are listed explicitly with the lastModified from the
// git history (the deploy pipeline updates this on each release). Dynamic
// routes (/anns/[slug], /marketplace/[slug], /datasets/[slug], /blog/[slug])
// are fetched at build time via the SDK with graceful fallback to the slug
// index pages if a service is unreachable.

const DOMAIN = "https://aigarth.cloud";
const NOW = new Date();

const STATIC: Array<{ path: string; priority?: number; changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"] }> = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/about", priority: 0.6 },
  { path: "/agents", priority: 0.7 },
  { path: "/ai-compute", priority: 0.8 },
  { path: "/anns", priority: 0.8, changeFrequency: "weekly" },
  { path: "/batch", priority: 0.6 },
  { path: "/blog", priority: 0.9, changeFrequency: "weekly" },
  { path: "/bpp9000", priority: 0.9, changeFrequency: "weekly" },
  { path: "/bpp9000/contribute", priority: 0.9, changeFrequency: "weekly" },
  { path: "/brand", priority: 0.4 },
  { path: "/careers", priority: 0.6 },
  { path: "/case-studies", priority: 0.7 },
  { path: "/clusters", priority: 0.6 },
  { path: "/contact", priority: 0.5 },
  { path: "/customers", priority: 0.7 },
  { path: "/datasets", priority: 0.7 },
  { path: "/developers", priority: 0.8 },
  { path: "/docs", priority: 0.8 },
  { path: "/ecosystem", priority: 0.7 },
  { path: "/embeddings", priority: 0.8 },
  { path: "/enterprise", priority: 0.8 },
  { path: "/fine-tuning", priority: 0.7 },
  { path: "/gpu-marketplace", priority: 0.7 },
  { path: "/image", priority: 0.7 },
  { path: "/inference", priority: 0.9 },
  { path: "/ipo", priority: 0.9 },
  { path: "/lp-qubic", priority: 0.7 },
  { path: "/marketplace", priority: 0.9, changeFrequency: "weekly" },
  { path: "/nodes", priority: 0.8 },
  { path: "/oracle", priority: 0.6 },
  { path: "/oracle-network", priority: 0.7 },
  { path: "/outsourced-computation", priority: 0.7 },
  { path: "/platform", priority: 0.8 },
  { path: "/press", priority: 0.5 },
  { path: "/pricing", priority: 0.9 },
  { path: "/products", priority: 0.8 },
  { path: "/reasoning", priority: 0.7 },
  { path: "/roadmap", priority: 0.6 },
  { path: "/security", priority: 0.7 },
  { path: "/stake-access", priority: 0.9 },
  { path: "/status", priority: 0.5 },
  { path: "/useful-proof-of-staking", priority: 0.9 },
  { path: "/video", priority: 0.7 },
  { path: "/voice", priority: 0.7 },
  { path: "/use-cases/material-science", priority: 0.7 },
  { path: "/use-cases/material-science/funnel", priority: 0.6 },
  { path: "/use-cases/video-synthesis", priority: 0.7 },
  { path: "/use-cases/video-synthesis/funnel", priority: 0.6 },
  { path: "/legal/aup", priority: 0.3 },
  { path: "/legal/privacy", priority: 0.3 },
  { path: "/legal/terms", priority: 0.3 },
];

// Try to fetch dynamic slugs. If the services aren't reachable, return an
// empty array and the sitemap will still ship with the index pages.
async function tryFetchSlugs(url: string): Promise<string[]> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: Array<{ slug?: string }> } | Array<{ slug?: string }>;
    const arr = Array.isArray(json) ? json : json.data || [];
    return arr.map((r) => r.slug).filter((s): s is string => typeof s === "string" && s.length > 0);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || DOMAIN;

  const [annSlugs, marketSlugs, datasetSlugs, blogSlugs] = await Promise.all([
    tryFetchSlugs(`${process.env.ANN_SERVICE_URL || "http://localhost:7006"}/v1/anns?limit=200`),
    tryFetchSlugs(`${process.env.MARKETPLACE_SERVICE_URL || "http://localhost:7007"}/v1/listings?limit=200`),
    tryFetchSlugs(`${process.env.DATASET_SERVICE_URL || "http://localhost:7009"}/v1/datasets?limit=200`),
    // Blog slugs come from the local file (no service)
    Promise.resolve([] as string[]),
  ]);

  const staticEntries: MetadataRoute.Sitemap = STATIC.map((s) => ({
    url: `${baseUrl}${s.path}`,
    lastModified: NOW,
    changeFrequency: s.changeFrequency,
    priority: s.priority ?? 0.5,
  }));

  const dynamicEntries: MetadataRoute.Sitemap = [
    ...annSlugs.map((slug) => ({ url: `${baseUrl}/anns/${slug}`, lastModified: NOW, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...marketSlugs.map((slug) => ({ url: `${baseUrl}/marketplace/${slug}`, lastModified: NOW, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...datasetSlugs.map((slug) => ({ url: `${baseUrl}/datasets/${slug}`, lastModified: NOW, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...blogSlugs.map((slug) => ({ url: `${baseUrl}/blog/${slug}`, lastModified: NOW, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];

  return [...staticEntries, ...dynamicEntries];
}
