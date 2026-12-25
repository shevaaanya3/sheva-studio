import type { MetadataRoute } from "next";
import { getProjects } from "@/lib/portfolio";
import { projectUrl } from "@/lib/model";
import { siteUrl } from "@/lib/config";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    "/",
    "/about",
    "/creative",
    "/product",
    "/playground",
    ...(await getProjects()).map(projectUrl),
  ].map((path) => ({ url: new URL(path, siteUrl).href }));
}
