import type { Metadata } from "next";
import Link from "next/link";
import ShareButtons from "./ShareButtons";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.newsbloombd.com";
const SITE_NAME = "NEWSBLOOM BD";

const categoryNames: Record<string, string> = {
  national: "জাতীয়",
  politics: "রাজনীতি",
  international: "আন্তর্জাতিক",
  world: "আন্তর্জাতিক",
  agriculture: "কৃষি ও গ্রামীণ অর্থনীতি",
  fisheries: "কৃষি ও গ্রামীণ অর্থনীতি",
  livestock: "কৃষি ও গ্রামীণ অর্থনীতি",
  "agriculture-rural-economy": "কৃষি ও গ্রামীণ অর্থনীতি",
  business: "ব্যবসা-বাণিজ্য",
  sports: "খেলাধুলা",
  entertainment: "বিনোদন",
  weather: "আবহাওয়া",
  science: "বিজ্ঞান ও প্রযুক্তি",
  technology: "বিজ্ঞান ও প্রযুক্তি",
  editorial: "সম্পাদকীয়",
  jobs: "চাকরি ও ক্যারিয়ার",
  education: "শিক্ষা",
};

function categoryLabel(category: string) {
  return categoryNames[category?.toLowerCase()] || category || "অন্যান্য";
}

function formatDate(date: string | null) {
  if (!date) return "তারিখ পাওয়া যায়নি";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "তারিখ পাওয়া যায়নি";

  return new Intl.DateTimeFormat("bn-BD", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  }).format(parsed);
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

type ArticleAuthor = {
  display_name: string;
  author_type: string;
  slug: string;
  bio: string | null;
};

async function getStory(slug: string) {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("stories")
    .select(
      "id, slug, title_bn, title_en, excerpt_bn, body_bn, body_en, category, image_url, author_id, byline_author_id, published_at, created_at"
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) return null;

  let authorName = `${SITE_NAME} ডেস্ক`;
  let authorType = "desk";
  let authorBio: string | null = null;
  let authorSlug: string | null = null;

  // First priority: selected publication byline
  if (data.byline_author_id) {
    const { data: author } = await supabase
      .from("authors")
      .select("display_name, author_type, slug, bio, is_active")
      .eq("id", data.byline_author_id)
      .maybeSingle();

    if (author) {
      authorName = author.display_name;
      authorType = author.author_type;
      authorBio = author.bio;
      authorSlug = author.is_active ? author.slug : null;
    }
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
}

async function getRelatedStories(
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
    .select("id, slug, title_bn, title_en, image_url, category, published_at, created_at")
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

  return data || [];
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const story = await getStory(params.slug);

  if (!story) {
    return {
      title: "সংবাদ পাওয়া যায়নি",
      robots: { index: false, follow: false },
    };
  }

  const title = story.title_bn || story.title_en || "সর্বশেষ সংবাদ";

  const description =
    story.excerpt_bn ||
    story.title_en ||
    `${title} — ${SITE_NAME}-এ বিস্তারিত পড়ুন।`;

  const canonicalUrl =
    `${SITE_URL}/news/${encodeURIComponent(story.slug)}`;

  return {
    title,
    description: description.slice(0, 300),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      url: canonicalUrl,
      siteName: SITE_NAME,
      title,
      description: description.slice(0, 300),
      publishedTime: story.published_at || story.created_at,
      modifiedTime: story.published_at || story.created_at,
      authors: [story.authorName],
      images: story.image_url
        ? [{ url: story.image_url, alt: title }]
        : undefined,
    },
    twitter: {
      card: story.image_url ? "summary_large_image" : "summary",
      title,
      description: description.slice(0, 300),
      images: story.image_url ? [story.image_url] : undefined,
    },
  };
}

export default async function NewsArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const story = await getStory(params.slug);

  if (!story) notFound();

  const relatedStories = await getRelatedStories(
    story.category,
    story.slug
  );

  const dateValue = story.published_at || story.created_at;
  const date = formatDate(dateValue);

  const wordCount = (story.body_bn || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const readingTime = Math.max(
    1, Math.ceil(wordCount / 200)
  ).toLocaleString("bn-BD");
  const category = categoryLabel(story.category);

  const canonicalUrl =
    `${SITE_URL}/news/${encodeURIComponent(story.slug)}`;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: story.title_bn,
    description: story.excerpt_bn || story.title_en || story.title_bn,
    image: story.image_url ? [story.image_url] : undefined,
    datePublished: dateValue,
    dateModified: dateValue,
    inLanguage: "bn-BD",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    author: {
      "@type":
        story.authorType === "desk" ? "Organization" : "Person",
      name: story.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/newsbloom-bd-favicon.png`,
      },
    },
  };

  return (
    <main className="article-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(articleSchema),
        }}
      />

      <Link
        href="/"
        style={{
          color: "#176044",
          textDecoration: "none",
          fontSize: 16,
        }}
      >
        ← প্রচ্ছদে ফিরে যান
      </Link>

      <div className="article-new-masthead">
        <Link href="/" aria-label="NEWSBLOOM BD">
          <img
            src="/newsbloom-bd-logo.png"
            alt="NEWSBLOOM BD"
          />
        </Link>
        <Link href="/search">সার্চ</Link>
      </div>

      <div className="article-header">
        <div className="article-brand">
          NEWSBLOOM BD · {category}
        </div>

        <span className="article-category">{category}</span>

        <h1>{story.title_bn}</h1>

        {story.title_en && (
          <p className="article-title-en">{story.title_en}</p>
        )}

        <div className="article-meta">
          <span>প্রকাশিত: {date}</span>
          <span>◷ {readingTime} মিনিটে পড়ুন</span>

          <span>
            {story.authorType === "desk"
              ? "প্রকাশনায়: "
              : "প্রতিবেদক: "}
            <strong>
              {story.authorSlug ? (
                <Link
                  href={`/author/${encodeURIComponent(story.authorSlug)}`}
                  className="nb-article-author-link"
                >
                  {story.authorName}
                </Link>
              ) : (
                story.authorName
              )}
            </strong>
          </span>
        </div>
      </div>

      <ShareButtons
        url={canonicalUrl}
        title={story.title_bn || story.title_en || SITE_NAME}
      />

      {story.image_url ? (
        <figure className="article-image">
          <img src={story.image_url} alt={story.title_bn} />
          <figcaption>ছবি: NEWSBLOOM BD</figcaption>
        </figure>
      ) : (
        <div className="article-image-placeholder">
          NEWSBLOOM BD
        </div>
      )}

      {story.excerpt_bn && (
        <div className="article-excerpt">
          {story.excerpt_bn}
        </div>
      )}

      <div className="article-body">
        {story.body_bn ||
          "এই সংবাদের বিস্তারিত তথ্য এখনো প্রকাশ করা হয়নি।"}
      </div>

      {story.body_en && (
        <section className="article-english">
          <h2>English Version</h2>
          <p>{story.body_en}</p>
        </section>
      )}

      {story.authorBio && (
        <div className="article-author-bio">
          <strong>{story.authorName}</strong>
          <p>{story.authorBio}</p>
        </div>
      )}

      {relatedStories.length > 0 && (
        <section className="nb-related">
          <h2>সম্পর্কিত সংবাদ</h2>

          <div className="nb-related-grid">
            {relatedStories.map((item) => (
              <Link
                key={item.id}
                href={`/news/${encodeURIComponent(item.slug)}`}
                className="nb-related-card"
              >
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.title_bn || item.title_en || ""}
                    loading="lazy"
                  />
                ) : (
                  <div className="nb-related-placeholder">
                    NEWSBLOOM BD
                  </div>
                )}

                <div className="nb-related-content">
                  <span>{categoryLabel(item.category)}</span>

                  <h3>{item.title_bn || item.title_en}</h3>

                  <time dateTime={item.published_at || item.created_at}>
                    {formatDate(item.published_at || item.created_at)}
                  </time>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="article-footer">
        <Link href="/">
          NEWSBLOOM BD · SEE BEYOND THE HEADLINES
        </Link>
      </div>
    </main>
  );
}