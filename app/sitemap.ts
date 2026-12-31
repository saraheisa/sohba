import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/majlis/monday/know-yourself/1"].map((path) => ({ url: `${SITE_URL}${path}` }));
}
