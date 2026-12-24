import { issueViewTicket } from "@/lib/article-view-ticket";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArticleContent from "../../../news/[slug]/ArticleContent";
import { getStory, getRelatedStories } from "@/lib/article-data";
import { getPublicAds } from "@/lib/public-ads";
import { hasEnglishTranslation } from "@/lib/article-language";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.newsbloombd.com";
const SITE_NAME = "NEWSBLOOM BD";

export async function generateMetadata(
  props: {
    params: Promise<{ slug: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const story = await getStory(params.slug);

  if (!story || !hasEnglishTranslation(story)) {
    return {
      title: "Article unavailable",
      robots: { index: false, follow: false },
    };
  }

  const title = story.title_en!.trim();
  const displayTitle = story.is_sponsored ? "Sponsored: " + title : title;

  const description =
    story.excerpt_en?.trim() ||
    story.body_en?.trim().replace(/\s+/g, " ").slice(0, 160) ||
    title;

  const bnUrl =
    `${SITE_URL}/news/${encodeURIComponent(story.slug)}`;

  const enUrl =
    `${SITE_URL}/en/news/${encodeURIComponent(story.slug)}`;

  return {
    title: displayTitle,
    description,

    alternates: {
      canonical: enUrl,
      languages: {
        bn: bnUrl,
        en: enUrl,
        "x-default": bnUrl,
      },
    },

    openGraph: {
      type: "article",
      locale: "en_GB",
      alternateLocale: ["bn_BD"],
      url: enUrl,
      siteName: SITE_NAME,
      title: displayTitle,
      description,
      publishedTime: story.published_at || story.created_at,
      authors: [story.authorName],
      images: story.image_url
        ? [{ url: story.image_url, alt: title }]
        : undefined,
    },

    twitter: {
      card: story.image_url
        ? "summary_large_image"
        : "summary",
      title: displayTitle,
      description,
      images: story.image_url
        ? [story.image_url]
        : undefined,
    },
  };
}

export default async function EnglishArticlePage(
  props: {
    params: Promise<{ slug: string }>;
  }
) {
  const params = await props.params;
  const story = await getStory(params.slug);

  if (!story || !hasEnglishTranslation(story)) {
    notFound();
  }

  const relatedStoriesPromise = getRelatedStories(
    story.category, story.slug
  ).catch(() => []);

  const adsPromise = story.is_sponsored
    ? Promise.resolve({})
    : getPublicAds(["article_top", "article_inline", "article_bottom"]);

  const canonicalUrl =
    `${SITE_URL}/en/news/${encodeURIComponent(story.slug)}`;

  const schema = {
    "@context": "https://schema.org",
    "@type": story.is_sponsored ? "Article" : "NewsArticle",
    "@id": `${canonicalUrl}#article`,
    url: canonicalUrl,
    headline: story.title_en,
    description: story.excerpt_en || story.title_en,
    articleBody: story.body_en,
    inLanguage: "en",
    datePublished: story.published_at || story.created_at,
    image: story.image_url ? [story.image_url] : undefined,
    isAccessibleForFree: true,

    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },

    author: {
      "@type": story.authorType === "desk"
        ? "Organization"
        : "Person",
      name: story.authorName,
      url: story.authorSlug
        ? `${SITE_URL}/author/${encodeURIComponent(story.authorSlug)}`
        : undefined,
    },

    publisher: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/newsbloom-bd-logo.png`,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />

      <ArticleContent
        story={story}
        viewTicket={issueViewTicket(story.slug)}
        relatedStoriesPromise={relatedStoriesPromise}
        adsPromise={adsPromise}
        canonicalUrl={canonicalUrl}
        pageLanguage="en"
      />
    </>
  );
}
