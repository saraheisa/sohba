import type { MetadataRoute } from "next";
import { knowYourself } from "@/data/series/know-yourself";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...knowYourself.lessons.map((lesson) => lesson.href)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
