import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { getPublicPortfolio } from "@/db/queries";
import { getSiteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("max");
  const base = getSiteUrl();
  const { projects, generatedAt } = await getPublicPortfolio();
  const lastModified = new Date(generatedAt);
  return [
    { url: `${base}/`, lastModified },
    { url: `${base}/classic`, lastModified },
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}`, lastModified })),
  ];
}
