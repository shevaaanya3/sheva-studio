import { backend, siteUrl } from "@/lib/config";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: backend() ? ["/admin", "/media/"] : ["/"],
    },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
