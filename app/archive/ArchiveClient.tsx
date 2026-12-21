"use client";

import { toArticleSummary } from "@/lib/article-language";

import SiteLogo from "@/app/SiteLogo";

import Image from "next/image";
import Link from "next/link";
import { SponsoredBadge } from "../SponsoredContent";
import ArticleLink from "../ArticleLink";
import { useLanguage } from "../LanguageProvider";
import {
  LocalText,
  LocalDate,
  LocalCategory,
  LanguageSwitch,
} from "../Bilingual";
import { FormEvent, useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

type Story = {
  has_english_translation?: boolean;
  is_sponsored: boolean;
  id: string;
  slug: string;
  title_bn: string;
  title_en: string | null;
  excerpt_bn: string | null;
  excerpt_en: string | null;
  category: string;
  image_url: string | null;
  published_at: string | null;
  created_at: string;
};


function canOptimizeImage(src: string) {
  try {
    const url = new URL(src);
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return !!base &&
      url.origin === new URL(base).origin &&
      url.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

const PAGE_SIZE = 10;

const categories = [
  { label: "সব বিভাগ", value: "" },
  { label: "জাতীয়", value: "national" },
  { label: "রাজনীতি", value: "politics" },
  { label: "আন্তর্জাতিক", value: "international" },
  { label: "কৃষি ও গ্রামীণ অর্থনীতি", value: "agriculture-rural-economy" },
  { label: "ব্যবসা-বাণিজ্য", value: "business" },
  { label: "খেলাধুলা", value: "sports" },
  { label: "বিনোদন", value: "entertainment" },
  { label: "আবহাওয়া", value: "weather" },
  { label: "বিজ্ঞান ও প্রযুক্তি", value: "science" },
  { label: "সম্পাদকীয়", value: "editorial" },
  { label: "চাকরি ও ক্যারিয়ার", value: "jobs" },
  { label: "শিক্ষা", value: "education" },
];

const categoryNames: Record<string, string> = {
  national: "জাতীয়",
  politics: "রাজনীতি",
  international: "আন্তর্জাতিক",
  world: "আন্তর্জাতিক",
  agriculture: "কৃষি ও গ্রামীণ অর্থনীতি",
  fisheries: "কৃষি ও গ্রামীণ অর্থনীতি",
  livestock: "কৃষি ও গ্রামীণ অর্থনীতি",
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

const categoryValues: Record<string, string[]> = {
  "agriculture-rural-economy": ["agriculture", "fisheries", "livestock", "agriculture-rural-economy"],
  international: ["international", "world"],
  science: ["science", "technology"],
};

function categoryLabel(value: string) {
  return categoryNames[value?.toLowerCase()] || value || "অন্যান্য";
}

function formatDate(value: string | null) {
  if (!value) return "প্রকাশের তারিখ নেই";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "প্রকাশের তারিখ নেই";

  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default function ArchiveClient({
  initialStories,
  initialTotalCount,
  initialError = "",
}: {
  initialStories: Story[];
  initialTotalCount: number;
  initialError?: string;
}) {
  const { lang, t } = useLanguage();
  const [stories, setStories] = useState<Story[]>(initialStories);
  const [category, setCategory] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(initialTotalCount);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [applied, setApplied] = useState({
    category: "",
    fromDate: "",
    toDate: "",
  });

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const skipInitialFetch = useRef(true);

  useEffect(() => {
    if (skipInitialFetch.current) {
      skipInitialFetch.current = false;
      return;
    }

    let active = true;

    async function loadArchive() {
      setLoading(true);
      setError("");

      const supabase = getSupabase();

      if (!supabase) {
        if (active) {
          setError("Supabase connection পাওয়া যায়নি।");
          setLoading(false);
        }
        return;
      }

      let request = supabase
        .from("stories")
        .select(
          "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,body_en,category,image_url,published_at,created_at,is_sponsored",
          { count: "exact" }
        )
        .eq("status", "published");

      if (applied.category) {
        const values = categoryValues[applied.category] || [applied.category];
        request = request.in("category", values);
      }

      if (applied.fromDate) {
        request = request.gte(
          "published_at",
          new Date(`${applied.fromDate}T00:00:00`).toISOString()
        );
      }

      if (applied.toDate) {
        request = request.lte(
          "published_at",
          new Date(`${applied.toDate}T23:59:59.999`).toISOString()
        );
      }

      const start = (page - 1) * PAGE_SIZE;
      const { data, error: queryError, count } = await request
        .order("published_at", { ascending: false })
        .range(start, start + PAGE_SIZE - 1);

      if (!active) return;

      if (queryError) {
        setError(queryError.message);
        setStories([]);
        setTotalCount(0);
      } else {
        setStories((data || []).map(toArticleSummary) as Story[]);
        setTotalCount(count || 0);
      }

      setLoading(false);
    }

    loadArchive();

    return () => {
      active = false;
    };
  }, [page, applied]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (fromDate && toDate && fromDate > toDate) {
      setError("শুরুর তারিখ শেষ তারিখের পরে হতে পারে না।");
      return;
    }

    setPage(1);
    setApplied({ category, fromDate, toDate });
  }

  function resetFilters() {
    setCategory("");
    setFromDate("");
    setToDate("");
    setPage(1);
    setApplied({ category: "", fromDate: "", toDate: "" });
    setError("");
  }

  return (
    <>
      <div className="top">
        {t("বাংলাদেশ ও বিশ্বের সংবাদ", "Bangladesh & World News")}
        <LanguageSwitch />
      </div>

      <header>
        <Link href="/" className="site-logo" aria-label="NEWSBLOOM BD Home">
          <SiteLogo alt="NEWSBLOOM BD" />
        </Link>
        <Link href="/search" className="archive-search-link">
          {t("সংবাদ খুঁজুন ⌕", "Search News ⌕")}
        </Link>
      </header>

      <nav aria-label="প্রধান বিভাগ">
        <Link href="/">{t("প্রচ্ছদ", "Home")}</Link>
        <Link href="/search">{t("সার্চ", "Search")}</Link>
        <Link href="/archive" aria-current="page">{t("সংবাদ আর্কাইভ", "News Archive")}</Link>
        {categories.slice(1).map((item) => (
          <Link href={`/category/${item.value}`} key={item.value}>
            {item.value ? <LocalCategory value={item.value} bn={item.label} /> : t("সব বিভাগ", "All Categories")}
          </Link>
        ))}
      </nav>

      <main className="archive-page">
        <section className="archive-heading">
          <small>NEWSBLOOM BD · NEWS ARCHIVE</small>
          <h1>{t("সংবাদ আর্কাইভ", "News Archive")}</h1>
          <p>
            {t("প্রকাশিত পুরোনো ও নতুন সংবাদ তারিখ এবং বিভাগ অনুযায়ী খুঁজে নিন।", "Browse published news by date and category.")}
          </p>
        </section>

        <form className="archive-filter" onSubmit={applyFilters}>
          <label>
            <span>{t("বিভাগ", "Category")}</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item.value || "all"} value={item.value}>
                  {item.value ? <LocalCategory value={item.value} bn={item.label} /> : t("সব বিভাগ", "All Categories")}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>{t("শুরুর তারিখ", "From Date")}</span>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </label>

          <label>
            <span>{t("শেষ তারিখ", "To Date")}</span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </label>

          <div className="archive-filter-actions">
            <button type="submit">{t("খুঁজুন", "Search")}</button>
            <button type="button" className="archive-reset" onClick={resetFilters}>
              {t("সব দেখুন", "Show All")}
            </button>
          </div>
        </form>

        <div className="archive-results-top">
          <h2>{t("প্রকাশিত সংবাদ", "Published News")}</h2>
          <span>
            {t("মোট", "Total")} {totalCount.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")} {t("টি সংবাদ", "articles")}
          </span>
        </div>

        {loading && <p className="archive-state">{t("সংবাদ লোড হচ্ছে...", "Loading news...")}</p>}

        {!loading && error && (
          <p className="archive-state archive-error" role="alert">
            {t("সংবাদ লোড করা যায়নি।", "Unable to load news.")}
          </p>
        )}

        {!loading && !error && stories.length === 0 && (
          <div className="archive-state archive-empty">
            <h2>{t("কোনো সংবাদ পাওয়া যায়নি", "No news found")}</h2>
            <p>{t("অন্য তারিখ বা বিভাগ নির্বাচন করে আবার চেষ্টা করুন।", "Try another date or category.")}</p>
            <button type="button" onClick={resetFilters}>
              {t("সব সংবাদ দেখুন", "Show All News")}
            </button>
          </div>
        )}

        {!loading && !error && stories.length > 0 && (
          <>
            <div className="archive-list">
              {stories.map((story) => (
                <article className="archive-item" key={story.id}>
                  <ArticleLink
                    story={story}
                    className="archive-item-link"
                  >
                    {story.image_url ? (
                      canOptimizeImage(story.image_url) ? (
                        <Image
                          src={story.image_url}
                          alt={story.title_bn}
                          width={480}
                          height={270}
                          sizes="(max-width: 768px) 35vw, 240px"
                          quality={75}
                          loading="lazy"
                        />
                      ) : (
                        <img
                          src={story.image_url}
                          alt={story.title_bn}
                          loading="lazy"
                        />
                      )
                    ) : (
                      <div className="archive-item-placeholder">
                        NEWSBLOOM BD
                      </div>
                    )}

                    <div className="archive-item-content">
                      <small>
                        <LocalCategory value={story.category} bn={categoryLabel(story.category)} /> ·{" "}
                        <LocalDate value={story.published_at || story.created_at} />
                      </small>
                      <h3><SponsoredBadge sponsored={story.is_sponsored} /><LocalText bn={story.title_bn} en={story.title_en} /></h3>
                      
                      {(story.excerpt_bn || story.excerpt_en) && (
          <p><LocalText bn={story.excerpt_bn || ""} en={story.excerpt_en} /></p>
        )}
                      <b>{t("বিস্তারিত পড়ুন ↗", "Read More ↗")}</b>
                    </div>
                  </ArticleLink>
                </article>
              ))}
            </div>

            <div className="archive-pagination">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                {t("← আগের পৃষ্ঠা", "← Previous")}
              </button>

              <span>
                {t("পৃষ্ঠা", "Page")} {page.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")} /{" "}
                {totalPages.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
              >
                {t("পরের পৃষ্ঠা →", "Next →")}
              </button>
            </div>
          </>
        )}
      </main>

      <footer>
        <h2>NEWSBLOOM BD</h2>
        <b>SEE BEYOND THE HEADLINES</b>
        <div className="nb-footer-links">
          <Link href="/about"><LocalText bn="আমাদের সম্পর্কে" en="About Us" /></Link>
          <Link href="/contact"><LocalText bn="যোগাযোগ" en="Contact" /></Link>
          <Link href="/editorial-policy"><LocalText bn="সম্পাদকীয় নীতিমালা" en="Editorial Policy" /></Link>
          <Link href="/privacy"><LocalText bn="গোপনীয়তা নীতি" en="Privacy Policy" /></Link>
        </div>
        <small>© NEWSBLOOM BD. All rights reserved.</small>
      </footer>
    </>
  );
}
