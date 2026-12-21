import type { MetadataRoute } from "next";
import { getSupabase } from "@/lib/supabase";
import { hasEnglishTranslation } from "@/lib/article-language";

const SITE_URL = "https://www.newsbloombd.com";

export const revalidate = 300;

const categories = [
  "national",
  "politics",
  "international",
  "agriculture-rural-economy",
  "business",
  "sports",
  "entertainment",
  "weather",
  "science",
  "editorial",
  "jobs",
  "education",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL },
    { url: `${SITE_URL}/archive` },
    { url: `${SITE_URL}/about` },
    { url: `${SITE_URL}/contact` },
    { url: `${SITE_URL}/editorial-policy` },
    { url: `${SITE_URL}/privacy` },
    ...categories.map((slug) => ({
      url: `${SITE_URL}/category/${slug}`,
    })),
  ];

  const supabase = getSupabase();

  if (!supabase) return staticRoutes;

  const articleRoutes: MetadataRoute.Sitemap = [];
  const authorRoutes: MetadataRoute.Sitemap = [];
  const pageSize = 500;

  // Published articles with pagination
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await supabase
      .from("stories")
      .select("id,slug,title_en,excerpt_bn,excerpt_en,body_en,published_at,updated_at,created_at")
      .eq("status", "published")
      .order("id", { ascending: true })
      .range(start, start + pageSize - 1);

    if (error) {
      throw new Error(`Article sitemap: ${error.message}`);
    }

    for (const story of data || []) {
      if (story.slug) {
        const bn = `${SITE_URL}/news/${encodeURIComponent(story.slug)}`;
        const en = `${SITE_URL}/en/news/${encodeURIComponent(story.slug)}`;
        const translated = hasEnglishTranslation(story);
        const times = [story.published_at, story.updated_at, story.created_at]
          .filter(Boolean).map(value => Date.parse(value)).filter(Number.isFinite);
        const lastModified = times.length ? new Date(Math.max(...times)) : undefined;
        const alternates = translated ? { languages: { bn, en, "x-default": bn } } : undefined;
        articleRoutes.push({ url: bn, lastModified, alternates });

        if (translated) articleRoutes.push({ url: en, lastModified, alternates });
      }
    }

    if (!data || data.length < pageSize) break;
  }

  // Active author profiles
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await supabase
      .from("authors")
      .select("id,slug")
      .eq("is_active", true)
      .order("id", { ascending: true })
      .range(start, start + pageSize - 1);

    if (error) {
      throw new Error(`Author sitemap: ${error.message}`);
    }

    for (const author of data || []) {
      if (author.slug) {
        authorRoutes.push({
          url: `${SITE_URL}/author/${encodeURIComponent(author.slug)}`,
        });
      }
    }

    if (!data || data.length < pageSize) break;
  }

  return [
    ...staticRoutes,
    ...articleRoutes,
    ...authorRoutes,
  ];
}
