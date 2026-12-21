import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.newsbloombd.com";
const SITE_NAME = "NEWSBLOOM BD";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const supabase = getSupabase();

  if (!supabase) {
    return new Response("Database unavailable", {
      status: 503,
    });
  }

  const now = new Date();
  const cutoff = new Date(
    now.getTime() - 48 * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from("stories")
    .select("slug,title_bn,published_at")
    .eq("status", "published")
    .eq("is_sponsored", false)
    .gte("published_at", cutoff)
    .lte("published_at", now.toISOString())
    .order("published_at", { ascending: false })
    .limit(1000);

  if (error) {
    console.error("News sitemap:", error.message);

    return new Response("News sitemap unavailable", {
      status: 503,
    });
  }

  const entries = (data || [])
    .filter(
      (story) =>
        story.slug &&
        story.title_bn?.trim() &&
        story.published_at
    )
    .map((story) => {
      const url =
        `${SITE_URL}/news/${encodeURIComponent(story.slug)}`;

      return `
  <url>
    <loc>${escapeXml(url)}</loc>
    <news:news>
      <news:publication>
        <news:name>${SITE_NAME}</news:name>
        <news:language>bn</news:language>
      </news:publication>
      <news:publication_date>${new Date(
        story.published_at
      ).toISOString()}</news:publication_date>
      <news:title>${escapeXml(story.title_bn)}</news:title>
    </news:news>
  </url>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${entries}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control":
        "public, s-maxage=300, stale-while-revalidate=60",
    },
  });
}
