"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

type Story = {
  id: string;
  slug: string;
  title_bn: string;
  title_en: string | null;
  excerpt_bn: string | null;
  category: string;
  image_url: string | null;
  published_at: string | null;
  created_at: string;
};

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
  "agriculture-rural-economy": ["agriculture", "fisheries", "livestock"],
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

export default function ArchivePage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [category, setCategory] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState({
    category: "",
    fromDate: "",
    toDate: "",
  });

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  useEffect(() => {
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
          "id,slug,title_bn,title_en,excerpt_bn,category,image_url,published_at,created_at",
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
        setStories((data || []) as Story[]);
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
        বাংলাদেশ ও বিশ্বের সংবাদ
        <span>বাংলা | English</span>
      </div>

      <header>
        <Link href="/" className="site-logo" aria-label="NEWSBLOOM BD Home">
          <img src="/newsbloom-bd-logo.png" alt="NEWSBLOOM BD" />
        </Link>
        <Link href="/search" className="archive-search-link">
          সংবাদ খুঁজুন ⌕
        </Link>
      </header>

      <nav aria-label="প্রধান বিভাগ">
        <Link href="/">প্রচ্ছদ</Link>
        <Link href="/search">সার্চ</Link>
        <Link href="/archive" aria-current="page">সংবাদ আর্কাইভ</Link>
        {categories.slice(1).map((item) => (
          <Link href={`/category/${item.value}`} key={item.value}>
            {item.label}
          </Link>
        ))}
      </nav>

      <main className="archive-page">
        <section className="archive-heading">
          <small>NEWSBLOOM BD · NEWS ARCHIVE</small>
          <h1>সংবাদ আর্কাইভ</h1>
          <p>
            প্রকাশিত পুরোনো ও নতুন সংবাদ তারিখ এবং বিভাগ অনুযায়ী খুঁজে নিন।
          </p>
        </section>

        <form className="archive-filter" onSubmit={applyFilters}>
          <label>
            <span>বিভাগ</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item.value || "all"} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>শুরুর তারিখ</span>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </label>

          <label>
            <span>শেষ তারিখ</span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </label>

          <div className="archive-filter-actions">
            <button type="submit">খুঁজুন</button>
            <button type="button" className="archive-reset" onClick={resetFilters}>
              সব দেখুন
            </button>
          </div>
        </form>

        <div className="archive-results-top">
          <h2>প্রকাশিত সংবাদ</h2>
          <span>
            মোট {totalCount.toLocaleString("bn-BD")} টি সংবাদ
          </span>
        </div>

        {loading && <p className="archive-state">সংবাদ লোড হচ্ছে...</p>}

        {!loading && error && (
          <p className="archive-state archive-error" role="alert">
            সংবাদ লোড করা যায়নি: {error}
          </p>
        )}

        {!loading && !error && stories.length === 0 && (
          <div className="archive-state archive-empty">
            <h2>কোনো সংবাদ পাওয়া যায়নি</h2>
            <p>অন্য তারিখ বা বিভাগ নির্বাচন করে আবার চেষ্টা করুন।</p>
            <button type="button" onClick={resetFilters}>
              সব সংবাদ দেখুন
            </button>
          </div>
        )}

        {!loading && !error && stories.length > 0 && (
          <>
            <div className="archive-list">
              {stories.map((story) => (
                <article className="archive-item" key={story.id}>
                  <Link
                    href={`/news/${encodeURIComponent(story.slug)}`}
                    className="archive-item-link"
                  >
                    {story.image_url ? (
                      <img src={story.image_url} alt={story.title_bn} />
                    ) : (
                      <div className="archive-item-placeholder">
                        NEWSBLOOM BD
                      </div>
                    )}

                    <div className="archive-item-content">
                      <small>
                        {categoryLabel(story.category)} ·{" "}
                        {formatDate(story.published_at)}
                      </small>
                      <h3>{story.title_bn}</h3>
                      {story.title_en && <p>{story.title_en}</p>}
                      {story.excerpt_bn && <p>{story.excerpt_bn}</p>}
                      <b>বিস্তারিত পড়ুন ↗</b>
                    </div>
                  </Link>
                </article>
              ))}
            </div>

            <div className="archive-pagination">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                ← আগের পৃষ্ঠা
              </button>

              <span>
                পৃষ্ঠা {page.toLocaleString("bn-BD")} /{" "}
                {totalPages.toLocaleString("bn-BD")}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
              >
                পরের পৃষ্ঠা →
              </button>
            </div>
          </>
        )}
      </main>

      <footer>
        <h2>NEWSBLOOM BD</h2>
        <b>SEE BEYOND THE HEADLINES</b>
        <p>আমাদের সম্পর্কে　|　যোগাযোগ　|　সম্পাদকীয় নীতিমালা</p>
        <small>© NEWSBLOOM BD. All rights reserved.</small>
      </footer>
    </>
  );
}
