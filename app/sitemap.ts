import type { MetadataRoute } from "next";
import { getSupabase } from "@/lib/supabase";

const SITE_URL = "https://news-orbit-tau.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "",
    "/search",
    "/archive",
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: route === "" ? 1 : 0.6,
  }));

  const supabase = getSupabase();
  if (!supabase) return staticRoutes;

  const { data } = await supabase
    .from("stories")
    .select("slug, published_at, created_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  const articleRoutes = (data || []).map((story) => ({
    url: `${SITE_URL}/news/${encodeURIComponent(story.slug)}`,
    lastModified: new Date(story.published_at || story.created_at),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...articleRoutes];
}

