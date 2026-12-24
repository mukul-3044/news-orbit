"use client";

import SiteLogo from "@/app/SiteLogo";

import { Suspense, use, useEffect } from "react";

import Link from "next/link";
import ArticleLink from "../../ArticleLink";
import ShareButtons from "./ShareButtons";
import { SponsorDisclosure, SponsoredBadge } from "../../SponsoredContent";
import PublicAdBanner from "../../ads/PublicAdBanner";
import type { PublicAds } from "@/lib/ad-types";
import { findInlineAdBreak } from "@/lib/article-ad-break";
import { useLanguage } from "../../LanguageProvider";
import { hasEnglishTranslation } from "@/lib/article-language";

type Story = {
  is_sponsored: boolean;
  sponsor_name: string | null;
  sponsor_url: string | null;
  slug: string;
  title_bn: string;
  title_en: string | null;
  excerpt_bn: string | null;
  excerpt_en: string | null;
  body_bn: string | null;
  body_en: string | null;
  category: string;
  image_url: string | null;
  published_at: string | null;
  created_at: string | null;
  authorName: string;
  authorType: string;
  authorBio: string | null;
  authorSlug: string | null;
};

type RelatedStory = {
  has_english_translation?: boolean;
  is_sponsored: boolean;
  id: string | number;
  slug: string;
  title_bn: string;
  title_en: string | null;
  image_url: string | null;
  category: string;
  published_at: string | null;
  created_at: string | null;
};

const categories: Record<string, [string, string]> = {
  national: ["জাতীয়", "National"],
  politics: ["রাজনীতি", "Politics"],
  international: ["আন্তর্জাতিক", "World"],
  world: ["আন্তর্জাতিক", "World"],
  agriculture: ["কৃষি ও গ্রামীণ অর্থনীতি", "Agriculture & Rural Economy"],
  fisheries: ["কৃষি ও গ্রামীণ অর্থনীতি", "Agriculture & Rural Economy"],
  livestock: ["কৃষি ও গ্রামীণ অর্থনীতি", "Agriculture & Rural Economy"],
  "agriculture-rural-economy": ["কৃষি ও গ্রামীণ অর্থনীতি", "Agriculture & Rural Economy"],
  business: ["ব্যবসা-বাণিজ্য", "Business"],
  sports: ["খেলাধুলা", "Sports"],
  entertainment: ["বিনোদন", "Entertainment"],
  weather: ["আবহাওয়া", "Weather"],
  science: ["বিজ্ঞান ও প্রযুক্তি", "Science & Technology"],
  technology: ["বিজ্ঞান ও প্রযুক্তি", "Science & Technology"],
  editorial: ["সম্পাদকীয়", "Editorial"],
  jobs: ["চাকরি ও ক্যারিয়ার", "Careers"],
  education: ["শিক্ষা", "Education"],
};


function DeferredAd({
  promise,
  placement,
  language,
}: {
  promise: Promise<PublicAds>;
  placement: "article_top" | "article_inline" | "article_bottom";
  language: "bn" | "en";
}) {
  const ads = use(promise);
  return <PublicAdBanner ad={ads[placement]} language={language} />;
}

function DeferredRelated({
  promise,
  render,
}: {
  promise: Promise<RelatedStory[]>;
  render: (stories: RelatedStory[]) => React.ReactNode;
}) {
  return <>{render(use(promise))}</>;
}

export default function ArticleContent({
  story,
  viewTicket,
  relatedStoriesPromise,
  adsPromise,
  canonicalUrl,
  pageLanguage,
}: {
  story: Story;
  viewTicket: string | null;
  relatedStoriesPromise: Promise<RelatedStory[]>;
  adsPromise: Promise<PublicAds>;
  canonicalUrl: string;
  pageLanguage?: "bn" | "en";
}) {
  const { lang: preferredLanguage, setLang } = useLanguage();

  // Count one article view per browser tab session.
  useEffect(() => {
    if (!viewTicket) return;
    const key = `newsbloom:view:${story.slug}`;

    try { if (sessionStorage.getItem(key)) return; } catch {}

    function detectReferralSource():
      "facebook" | "whatsapp" | "google" | "direct" | "other" {

      const params = new URLSearchParams(window.location.search);
      const utmSource = (params.get("utm_source") || "")
        .toLowerCase()
        .trim()
        .replace(/[\s_-]/g, "");

      if (utmSource) {
        if (
          utmSource.includes("facebook") ||
          utmSource === "fb" ||
          utmSource === "meta"
        ) return "facebook";

        if (
          utmSource.includes("whatsapp") ||
          utmSource === "wa"
        ) return "whatsapp";

        if (utmSource.includes("google")) return "google";

        if (utmSource === "direct") return "direct";

        return "other";
      }

      if (!document.referrer) return "direct";

      try {
        const refHost = new URL(document.referrer)
          .hostname.toLowerCase().replace(/^www\./, "");

        const currentHost = window.location.hostname
          .toLowerCase().replace(/^www\./, "");

        if (refHost === currentHost) return "direct";

        if (
          refHost === "facebook.com" ||
          refHost.endsWith(".facebook.com") ||
          refHost === "fb.com" ||
          refHost.endsWith(".fb.com") ||
          refHost === "fb.watch"
        ) return "facebook";

        if (
          refHost === "whatsapp.com" ||
          refHost.endsWith(".whatsapp.com") ||
          refHost.endsWith(".whatsapp.net") ||
          refHost === "wa.me"
        ) return "whatsapp";

        if (
          refHost === "google.com" ||
          refHost.startsWith("google.") ||
          refHost.endsWith(".google.com")
        ) return "google";

        return "other";
      } catch {
        return "other";
      }
    }

    const source = detectReferralSource();

    try { sessionStorage.setItem(key, "1"); } catch {}

    fetch("/api/article-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: viewTicket,
        source,
      }),
      keepalive: true,
    })
      .then((response) => {
        if (!response.ok) {
          try { sessionStorage.removeItem(key); } catch {}
        }
      })
      .catch(() => {
        try { sessionStorage.removeItem(key); } catch {}
      });
  }, [story.slug, viewTicket]);


  const lang = pageLanguage || preferredLanguage;

  const t = (bn: string, en: string) =>
    lang === "en" ? en : bn;

  const englishAvailable = hasEnglishTranslation(story);

  const banglaUrl = `/news/${encodeURIComponent(story.slug)}`;
  const englishUrl = `/en/news/${encodeURIComponent(story.slug)}`;

  const title = lang === "en"
    ? story.title_en?.trim() || story.title_bn
    : story.title_bn || story.title_en || "NEWSBLOOM BD";

  const excerpt = lang === "en"
    ? story.excerpt_en?.trim() || story.excerpt_bn
    : story.excerpt_bn;

  const body = lang === "en"
    ? story.body_en?.trim() || story.body_bn
    : story.body_bn;

  const missingTranslation =
    lang === "en" &&
    (
      !story.title_en?.trim() ||
      (story.excerpt_bn?.trim() && !story.excerpt_en?.trim()) ||
      (story.body_bn?.trim() && !story.body_en?.trim())
    );

  function categoryLabel(category: string) {
    const labels = categories[category?.toLowerCase()];
    return labels
      ? labels[lang === "en" ? 1 : 0]
      : category || t("অন্যান্য", "Other");
  }

  function formatDate(value: string | null) {
    if (!value || Number.isNaN(new Date(value).getTime())) {
      return t("তারিখ পাওয়া যায়নি", "Date unavailable");
    }

    return new Intl.DateTimeFormat(
      lang === "bn" ? "bn-BD" : "en-GB",
      {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "long",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Dhaka",
      }
    ).format(new Date(value));
  }

  const readingTime = Math.max(
    1,
    Math.ceil(
      (body || "").trim().split(/\s+/).filter(Boolean).length / 200
    )
  ).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB");

  const category = categoryLabel(story.category);
  const inlineBreak = body && !story.is_sponsored ? findInlineAdBreak(body) : null;

  return (
    <main className="article-page" lang={lang}>

      <Link href="/" style={{ color: "#176044", textDecoration: "none" }}>
        {t("← প্রচ্ছদে ফিরে যান", "← Back to Home")}
      </Link>

      <div className="article-new-masthead">
        <Link href="/" aria-label="NEWSBLOOM BD">
          <SiteLogo alt="NEWSBLOOM BD" />
        </Link>

        <div className="nb-article-actions">
          <div className="nb-article-language">
            {pageLanguage ? (
              <>
                <Link
                  href={banglaUrl}
                  aria-current={lang === "bn" ? "page" : undefined}
                  onClick={() => setLang("bn")}
                >
                  বাংলা
                </Link>

                {englishAvailable && (
                  <Link
                    href={englishUrl}
                    aria-current={lang === "en" ? "page" : undefined}
                    onClick={() => setLang("en")}
                  >
                    English
                  </Link>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  aria-pressed={lang === "bn"}
                  onClick={() => setLang("bn")}
                >
                  বাংলা
                </button>

                <button
                  type="button"
                  aria-pressed={lang === "en"}
                  onClick={() => setLang("en")}
                >
                  English
                </button>
              </>
            )}
          </div>

          <Link href="/search">
            {t("সার্চ", "Search")}
          </Link>
        </div>
      </div>

      <div className="article-header">
        <SponsorDisclosure sponsored={story.is_sponsored} sponsorName={story.sponsor_name}
          sponsorUrl={story.sponsor_url} language={lang} />

        <div className="article-brand">
          NEWSBLOOM BD · {category}
        </div>

        <span className="article-category">
          {category}
        </span>

        <h1>{title}</h1>

        <div className="article-meta">

          <span>
            {t("প্রকাশিত:", "Published:")}{" "}
            {formatDate(story.published_at || story.created_at)}
          </span>

          <span>
            ◷ {readingTime} {t("মিনিটে পড়ুন", "min read")}
          </span>

          <span>
            {story.authorType === "desk"
              ? t("প্রকাশনায়: ", "Published by: ")
              : t("প্রতিবেদক: ", "Reporter: ")}

            <strong>
              {story.authorSlug ? (
                <Link
                  href={`/author/${encodeURIComponent(story.authorSlug)}`}
                  className="nb-article-author-link"
                >
                  {story.authorName}
                </Link>
              ) : story.authorName}
            </strong>
          </span>

        </div>
      </div>

      <ShareButtons url={canonicalUrl} title={story.is_sponsored ? t("স্পনসর্ড কনটেন্ট: ", "Sponsored: ") + title : title} />

      {missingTranslation && (
        <div className="nb-translation-notice">
          English translation is not yet available for all parts
          of this article. Original Bangla content is shown where needed.
        </div>
      )}

      {story.image_url ? (
        <figure className="article-image">
          <img
            src={story.image_url}
            alt={title}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          <figcaption>
            {t("ছবি", "Photo")}: NEWSBLOOM BD
          </figcaption>
        </figure>
      ) : (
        <div className="article-image-placeholder">
          NEWSBLOOM BD
        </div>
      )}

      {excerpt && (
        <div className="article-excerpt">
          {excerpt}
        </div>
      )}

      {!story.is_sponsored && <Suspense fallback={null}><DeferredAd promise={adsPromise} placement="article_top" language={lang} /></Suspense>}

      <div
        className="article-body"
        style={{ whiteSpace: "pre-wrap" }}
      >
        {body && inlineBreak !== null ? (
          <>
            {body.slice(0, inlineBreak)}
            <Suspense fallback={null}><DeferredAd promise={adsPromise} placement="article_inline" language={lang} /></Suspense>
            {body.slice(inlineBreak)}
          </>
        ) : body || t(
          "এই সংবাদের বিস্তারিত তথ্য এখনো প্রকাশ করা হয়নি।",
          "The full details of this news article are not yet available."
        )}
      </div>

      {story.authorBio && (
        <div className="article-author-bio">
          <strong>{story.authorName}</strong>
          <p>{story.authorBio}</p>
        </div>
      )}

      {!story.is_sponsored && <Suspense fallback={null}><DeferredAd promise={adsPromise} placement="article_bottom" language={lang} /></Suspense>}

      <Suspense fallback={null}>
        <DeferredRelated
          promise={relatedStoriesPromise}
          render={relatedStories => relatedStories.length > 0 && (
        <section className="nb-related">

          <h2>{t("সম্পর্কিত সংবাদ", "Related News")}</h2>

          <div className="nb-related-grid">
            {relatedStories.map(item => {
              const itemTitle = lang === "en"
                ? item.title_en?.trim() || item.title_bn
                : item.title_bn || item.title_en || "";

              return (
                <ArticleLink
                  key={item.id}
                  story={item} language={lang}
                  className="nb-related-card"
                >
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={itemTitle}
                      loading="lazy"
                    />
                  ) : (
                    <div className="nb-related-placeholder">
                      NEWSBLOOM BD
                    </div>
                  )}

                  <div className="nb-related-content">
                    <span>{categoryLabel(item.category)}</span>

                    <h3><SponsoredBadge sponsored={item.is_sponsored} language={lang} />{itemTitle}</h3>

                    <time dateTime={
                      item.published_at || item.created_at || undefined
                    }>
                      {formatDate(item.published_at || item.created_at)}
                    </time>
                  </div>
                </ArticleLink>
              );
            })}
          </div>
        </section>
          )}
        />
      </Suspense>

      <div className="article-footer">
        <Link href="/">
          NEWSBLOOM BD · SEE BEYOND THE HEADLINES
        </Link>
        <div className="nb-footer-links">
          <Link href="/about">{t("আমাদের সম্পর্কে", "About Us")}</Link>
          <Link href="/contact">{t("যোগাযোগ", "Contact")}</Link>
          <Link href="/editorial-policy">{t("সম্পাদকীয় নীতিমালা", "Editorial Policy")}</Link>
          <Link href="/privacy">{t("গোপনীয়তা নীতি", "Privacy Policy")}</Link>
        </div>

      </div>

    </main>
  );
}
