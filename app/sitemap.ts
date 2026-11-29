import type { MetadataRoute } from "next";
import { getSupabase } from "@/lib/supabase";

// Official NEWSBLOOM BD domain
const SITE_URL = "https://www.newsbloombd.com";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {

  // Static pages
  const staticRoutes = [
    "",
    "/archive",
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: route === "" ? 1 : 0.6,
  }));

  const supabase = getSupabase();

  if (!supabase) return staticRoutes;

  // Fetch only published news
  const { data, error } = await supabase
    .from("stories")
    .select("slug, published_at, created_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (error) {
    console.error("Sitemap generation error:", error);
    return staticRoutes;
  }

  // Generate article URLs
  const articleRoutes = (data || [])
    .filter((story) => story.slug)
    .map((story) => ({
      url: `${SITE_URL}/news/${encodeURIComponent(story.slug)}`,
      lastModified: new Date(
        story.published_at || story.created_at || new Date()
      ),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  return [...staticRoutes, ...articleRoutes];
}
