import { issueViewTicket } from "@/lib/article-view-ticket";
import { Suspense } from "react";
import ArticleDeferredExtras from "./ArticleDeferredExtras";
import type { Metadata } from "next";
import ArticleContent from "./ArticleContent";
import { notFound } from "next/navigation";
import { getStory } from "@/lib/article-data";
import { hasEnglishTranslation } from "@/lib/article-language";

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

export async function generateMetadata(
  props: {
    params: Promise<{ slug: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const story = await getStory(params.slug);

  if (!story) {
    return {
      title: "সংবাদ পাওয়া যায়নি",
      robots: { index: false, follow: false },
    };
  }

  const title = story.title_bn || story.title_en || "সর্বশেষ সংবাদ";
  const displayTitle = story.is_sponsored ? "স্পনসর্ড কনটেন্ট: " + title : title;

  const description =
    story.excerpt_bn?.trim() ||
    story.body_bn?.trim().replace(/\s+/g, " ").slice(0, 160) ||
    `${title} — ${SITE_NAME}-এ বিস্তারিত পড়ুন।`;

  const canonicalUrl =
    `${SITE_URL}/news/${encodeURIComponent(story.slug)}`;

  return {
    title: displayTitle,
    description: description.slice(0, 300),
    alternates: {
      canonical: canonicalUrl,
      languages: hasEnglishTranslation(story)
        ? {
            bn: canonicalUrl,
            en: `${SITE_URL}/en/news/${encodeURIComponent(story.slug)}`,
            "x-default": canonicalUrl,
          }
        : undefined,
    },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      url: canonicalUrl,
      siteName: SITE_NAME,
      title: displayTitle,
      description: description.slice(0, 300),
      publishedTime: story.published_at || story.created_at,
      modifiedTime: story.updated_at && new Date(story.updated_at).getTime() > new Date(story.published_at || story.created_at).getTime() ? story.updated_at : story.published_at || story.created_at,
      authors: [story.authorName],
      images: story.image_url
        ? [{ url: story.image_url, alt: title }]
        : undefined,
    },
    twitter: {
      card: story.image_url ? "summary_large_image" : "summary",
      title: displayTitle,
      description: description.slice(0, 300),
      images: story.image_url ? [story.image_url] : undefined,
    },
  };
}

export default async function NewsArticlePage(
  props: {
    params: Promise<{ slug: string }>;
  }
) {
  const params = await props.params;
  const story = await getStory(params.slug);

  if (!story) notFound();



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
    "@type": story.is_sponsored ? "Article" : "NewsArticle",
    "@id": `${canonicalUrl}#article`,
    url: canonicalUrl,
    headline: story.title_bn || story.title_en,
    description:
      story.excerpt_bn?.trim() ||
      story.body_bn?.trim().replace(/\s+/g, " ").slice(0, 160) ||
      story.title_bn,
    articleBody: story.body_bn || undefined,
    articleSection: categoryLabel(story.category),
    image: story.image_url ? [story.image_url] : undefined,
    datePublished: dateValue,
    dateModified: story.updated_at && new Date(story.updated_at).getTime() > new Date(dateValue).getTime() ? story.updated_at : dateValue,
    inLanguage: "bn-BD",
    isAccessibleForFree: true,

    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },

    author: {
      "@type":
        story.authorType === "desk" ? "Organization" : "Person",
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
          __html: safeJsonLd(articleSchema),
        }}
      />

      <ArticleContent
        story={story}
        viewTicket={issueViewTicket(story.slug)}
        relatedStories={[]}
        ads={{}}
        deferredExtras={
          <Suspense fallback={null}>
            <ArticleDeferredExtras
              category={story.category}
              slug={story.slug}
              sponsored={story.is_sponsored}
            />
          </Suspense>
        }
        canonicalUrl={canonicalUrl}
        pageLanguage="bn"
      />
    </>
  );
}
