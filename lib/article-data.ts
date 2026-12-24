import { cache } from "react";
import { toArticleSummary } from "./article-language";
import { getSupabase } from "@/lib/supabase";

const SITE_NAME = "NEWSBLOOM BD";

export const getStory = cache(async (slug: string) => {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("stories")
    .select(
      "id, slug, title_bn, title_en, excerpt_bn, excerpt_en, body_bn, body_en, category, image_url, author_id, byline_author_id, published_at, created_at, updated_at, is_sponsored, sponsor_name, sponsor_url, byline_author:authors!stories_byline_author_id_fkey(display_name, author_type, slug, bio, is_active)"
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) return null;

  let authorName = `${SITE_NAME} ডেস্ক`;
  let authorType = "desk";
  let authorBio: string | null = null;
  let authorSlug: string | null = null;

  // First priority: selected publication byline.
  // Fetch through the existing foreign-key relationship in the story query.
  const authorValue = data.byline_author as unknown;

  const author = (
    Array.isArray(authorValue)
      ? authorValue[0]
      : authorValue
  ) as {
    display_name: string;
    author_type: string;
    slug: string;
    bio: string | null;
    is_active: boolean;
  } | null;

  if (author) {
    authorName = author.display_name;
    authorType = author.author_type;
    authorBio = author.bio;
    authorSlug = author.is_active ? author.slug : null;
  }

  // Legacy fallback for older stories
  if (!data.byline_author_id && data.author_id) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", data.author_id)
      .maybeSingle();

    if (profile?.full_name) {
      authorName = profile.full_name;
      authorType = "reporter";
    }
  }

  return {
    ...data,
    authorName,
    authorType,
    authorBio,
    authorSlug,
  };
});

export async function getRelatedStories(
  category: string,
  slug: string
) {
  const supabase = getSupabase();
  if (!supabase) return [];

  const ruralCategories = [
    "agriculture",
    "fisheries",
    "livestock",
    "agriculture-rural-economy"
  ];

  const categories = ruralCategories.includes(category)
    ? ruralCategories
    : ["international", "world"].includes(category)
    ? ["international", "world"]
    : ["science", "technology"].includes(category)
    ? ["science", "technology"]
    : [category];

  const { data, error } = await supabase
    .from("stories")
    .select("id, slug, title_bn, title_en, excerpt_bn, excerpt_en, body_en, image_url, category, published_at, created_at,is_sponsored")
    .eq("status", "published")
    .in("category", categories)
    .neq("slug", slug)
    .order("published_at", {
      ascending: false,
      nullsFirst: false
    })
    .order("created_at", { ascending: false })
    .limit(4);

  if (error) {
    console.error("Related news query failed:", error.message);
    return [];
  }

  return (data || []).map(toArticleSummary);
}

