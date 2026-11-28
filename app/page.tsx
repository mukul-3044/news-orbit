"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

type Story = {
  id: string;
  slug: string;
  title_bn: string;
  title_en: string | null;
  excerpt_bn: string | null;
  excerpt_en: string | null;
  body_bn: string | null;
  body_en: string | null;
  category: string;
  image_url: string | null;
  status: string;
  is_breaking: boolean;
  published_at: string | null;
  created_at: string;
};

const navigation = [
  { label: "জাতীয়", slug: "national" },
  { label: "রাজনীতি", slug: "politics" },
  { label: "আন্তর্জাতিক", slug: "international" },
  { label: "কৃষি ও গ্রামীণ অর্থনীতি", slug: "agriculture-rural-economy" },
  { label: "ব্যবসা-বাণিজ্য", slug: "business" },
  { label: "খেলাধুলা", slug: "sports" },
  { label: "বিনোদন", slug: "entertainment" },
  { label: "আবহাওয়া", slug: "weather" },
  { label: "বিজ্ঞান ও প্রযুক্তি", slug: "science" },
  { label: "সম্পাদকীয়", slug: "editorial" },
  { label: "চাকরি ও ক্যারিয়ার", slug: "jobs" },
  { label: "শিক্ষা", slug: "education" },
];

const categoryNames: Record<string, string> = {
  national: "জাতীয়",
  politics: "রাজনীতি",
  world: "আন্তর্জাতিক",
  international: "আন্তর্জাতিক",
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

function categoryLabel(category: string) {
  return categoryNames[category?.toLowerCase()] || category || "অন্যান্য";
}

function formatDate(date: string | null) {
  if (!date) return "সর্বশেষ";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "সর্বশেষ";

  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

function storyHref(slug: string) {
  return `/news/${encodeURIComponent(slug)}`;
}

export default function Home() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStories() {
      const supabase = getSupabase();

      if (!supabase) {
        if (active) {
          setError("Supabase connection পাওয়া যায়নি।");
          setLoading(false);
        }
        return;
      }

      const { data, error: queryError } = await supabase
        .from("stories")
        .select(
          "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,body_bn,body_en,category,image_url,status,is_breaking,published_at,created_at"
        )
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(50);

      if (!active) return;

      if (queryError) {
        setError(queryError.message);
        setStories([]);
      } else {
        setError("");
        setStories((data || []) as Story[]);
      }

      setLoading(false);
    }

    loadStories();

    return () => {
      active = false;
    };
  }, []);

  const featured = stories[0];
  const breakingStories = stories.filter((story) => story.is_breaking);

  const ruralEconomyCount = stories.filter((story) =>
    ["agriculture", "fisheries", "livestock"].includes(
      story.category?.toLowerCase()
    )
  ).length;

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
        <label>বাংলাদেশ সংস্করণ　⌕</label>
      </header>

      <nav aria-label="প্রধান বিভাগ">
        <Link href="/">প্রচ্ছদ</Link>
        {navigation.map((item) => (
          <Link
            key={item.slug}
            href={`/category/${item.slug}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="breaking">
        <b className="breaking-label">BREAKING</b>

        {breakingStories.length > 0 ? (
          <div className="breaking-viewport">
            <div className="breaking-track">
              {[0, 1].map((copy) => (
                <div
                  className="breaking-group"
                  key={copy}
                  aria-hidden={copy === 1}
                >
                  {breakingStories.map((story) => (
                    <Link
                      key={`${copy}-${story.id}`}
                      href={storyHref(story.slug)}
                      className="breaking-item"
                      tabIndex={copy === 1 ? -1 : undefined}
                    >
                      <span>{story.title_bn}</span>
                      <small>{formatDate(story.published_at)}</small>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="breaking-empty">
            সর্বশেষ সংবাদ ও গুরুত্বপূর্ণ আপডেট
          </div>
        )}
      </div>

      <main>
        <section className="hero">
          <div>
            <small className="eyebrow">
              আজকের প্রধান সংবাদ · NEWSBLOOM BD
            </small>

            <em>
              {featured
                ? categoryLabel(featured.category)
                : "বিশেষ প্রতিবেদন"}
            </em>

            {featured ? (
              <Link
                href={storyHref(featured.slug)}
                style={{
                  color: "inherit",
                  textDecoration: "none",
                  display: "block",
                }}
              >
                <h1 style={{ cursor: "pointer" }}>{featured.title_bn}</h1>
              </Link>
            ) : (
              <h1>
                {loading
                  ? "সংবাদ লোড হচ্ছে..."
                  : "দেশ-বিদেশের খবর, তথ্য ও বিশ্লেষণ—এক জায়গায়"}
              </h1>
            )}

            <p>
              {featured?.excerpt_bn ||
                "বাংলাদেশ ও বিশ্বের জাতীয়, আন্তর্জাতিক, কৃষি, মৎস্য, প্রাণিসম্পদ, ব্যবসা ও অন্যান্য খাতের সংবাদ।"}
            </p>

            {featured?.slug ? (
              <Link className="btn" href={storyHref(featured.slug)}>
                বিস্তারিত সংবাদ পড়ুন ↗
              </Link>
            ) : (
              <a className="btn" href="#news">
                সর্বশেষ সংবাদ পড়ুন ↗
              </a>
            )}
          </div>

          <div
            className="orb"
            style={
              featured?.image_url
                ? {
                    backgroundImage: `url("${featured.image_url}")`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }
                : undefined
            }
          >
            {!featured?.image_url && (
              <div className="orb-brand">
                <span>NEWSBLOOM</span>
                <small>BD</small>
              </div>
            )}
          </div>
        </section>

        <section id="news">
          <div className="heading">
            <small>LATEST UPDATES</small>
            <h2>সর্বশেষ সংবাদ</h2>
          </div>

          {loading && <p>সংবাদ লোড হচ্ছে...</p>}

          {error && (
            <p role="alert">সংবাদ লোড করা যায়নি: {error}</p>
          )}

          {!loading && !error && stories.length === 0 && (
            <p>এখনো কোনো প্রকাশিত সংবাদ পাওয়া যায়নি।</p>
          )}

          <div className="grid">
            {stories.slice(0, 8).map((story, index) => (
              <article key={story.id}>
                <Link
                  href={storyHref(story.slug)}
                  style={{
                    display: "block",
                    color: "inherit",
                    textDecoration: "none",
                    height: "100%",
                  }}
                >
                  <div
                    className={`art art${index % 4}`}
                    style={
                      story.image_url
                        ? {
                            backgroundImage: `url("${story.image_url}")`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }
                        : undefined
                    }
                  >
                    <span>{categoryLabel(story.category)}</span>
                    {!story.image_url && (
                      <div className="news-placeholder">
                        <b>NEWSBLOOM BD</b>
                        <small>SEE BEYOND THE HEADLINES</small>
                      </div>
                    )}
                  </div>

                  <small>
                    {categoryLabel(story.category)}　·　
                    {formatDate(story.published_at)}
                  </small>
                  <h3>{story.title_bn}</h3>
                  <p>{story.excerpt_bn || ""}</p>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="sectors">
          <small>SPECIAL COVERAGE</small>
          <h2>কৃষি ও গ্রামীণ অর্থনীতি</h2>
          <p>
            কৃষি, মৎস্য, প্রাণিসম্পদ, খাদ্য নিরাপত্তা, প্রযুক্তি ও গ্রামীণ
            অর্থনীতির সংবাদ।
          </p>

          <Link
            className="btn"
            href="/category/agriculture-rural-economy"
          >
            সব সংবাদ দেখুন ↗
          </Link>

          <div className="sectorgrid">
            <b>
              কৃষি ও গ্রামীণ অর্থনীতি
              <small>{ruralEconomyCount} টি সংবাদ</small>
            </b>
          </div>
        </section>

        <section className="lower">
          <div>
            <small>NEWSROOM</small>
            <h2>সংবাদের বিভাগসমূহ</h2>

            {navigation.map((item) => {
              const count = stories.filter((story) => {
                const category = story.category?.toLowerCase();

                if (item.slug === "international") {
                  return ["world", "international"].includes(category);
                }

                if (item.slug === "science") {
                  return ["science", "technology"].includes(category);
                }

                if (item.slug === "agriculture-rural-economy") {
                  return ["agriculture", "fisheries", "livestock"].includes(
                    category
                  );
                }

                return category === item.slug;
              }).length;

              return (
                <Link
                  className="row"
                  key={item.slug}
                  href={`/category/${item.slug}`}
                  style={{ display: "block", color: "inherit" }}
                >
                  {item.label}
                  <span>{count} টি সংবাদ　↗</span>
                </Link>
              );
            })}
          </div>

          <aside>
            <small>NEWS DESK</small>
            <h2>NEWSBLOOM BD</h2>
            <p>বাংলাদেশ ও বিশ্বের সর্বশেষ সংবাদ</p>
            <small>SEE BEYOND THE HEADLINES</small>
          </aside>
        </section>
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
