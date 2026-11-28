
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

const cats = [
  { label: "জাতীয়", slug: "national", keys: ["national"] },
  { label: "রাজনীতি", slug: "politics", keys: ["politics"] },
  { label: "আন্তর্জাতিক", slug: "international", keys: ["international", "world"] },
  {
    label: "কৃষি ও গ্রামীণ অর্থনীতি",
    slug: "agriculture-rural-economy",
    keys: ["agriculture", "fisheries", "livestock"]
  },
  { label: "ব্যবসা-বাণিজ্য", slug: "business", keys: ["business"] },
  { label: "খেলাধুলা", slug: "sports", keys: ["sports"] },
  { label: "বিনোদন", slug: "entertainment", keys: ["entertainment"] },
  { label: "আবহাওয়া", slug: "weather", keys: ["weather"] },
  { label: "বিজ্ঞান ও প্রযুক্তি", slug: "science", keys: ["science", "technology"] },
  { label: "সম্পাদকীয়", slug: "editorial", keys: ["editorial"] },
  { label: "চাকরি ও ক্যারিয়ার", slug: "jobs", keys: ["jobs"] },
  { label: "শিক্ষা", slug: "education", keys: ["education"] }
];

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
  education: "শিক্ষা"
};

function categoryLabel(category: string) {
  return (
    categoryNames[category?.toLowerCase()] ||
    category ||
    "অন্যান্য"
  );
}

function formatDate(date: string | null) {
  if (!date) return "সর্বশেষ";

  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(date));
}

export default function Home() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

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

      const { data, error } = await supabase
        .from("stories")
        .select(
          "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,body_bn,body_en,category,image_url,status,is_breaking,published_at,created_at"
        )
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(30);

      if (!active) return;

      if (error) {
        setError(error.message);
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

  // Featured news
  const featured = stories[0];

  // All published breaking news
  const breakingStories = stories.filter(
    story => story.is_breaking
  );

  return (
    <>
      {/* TOP BAR */}

      <div className="top">
        বাংলাদেশ ও বিশ্বের সংবাদ
        <span>বাংলা | English</span>
      </div>

      {/* HEADER */}

      <header className="site-header">
        <Link href="/" className="site-logo" aria-label="NEWSBLOOM BD homepage">
          <img
            src="/newsbloom-bd-logo.png"
            alt="NEWSBLOOM BD"
          />
        </Link>

        <label className="edition-label">বাংলাদেশ সংস্করণ　⌕</label>

        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={menuOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen(open => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </header>

      {/* RESPONSIVE NAVIGATION */}

      <nav
        id="primary-navigation"
        className={`site-nav${menuOpen ? " is-open" : ""}`}
        aria-label="প্রধান নেভিগেশন"
      >
        <div className="site-nav-inner">
          <Link href="/" onClick={() => setMenuOpen(false)}>প্রচ্ছদ</Link>
          <Link href="/search" onClick={() => setMenuOpen(false)}>সার্চ</Link>
          <Link href="/archive" onClick={() => setMenuOpen(false)}>সংবাদ আর্কাইভ</Link>

          {cats.map(category => (
            <Link
              key={category.slug}
              href={`/category/${category.slug}`}
              onClick={() => setMenuOpen(false)}
            >
              {category.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* BREAKING NEWS TICKER */}

      <div className="breaking">
        <b className="breaking-label">BREAKING</b>

        {breakingStories.length > 0 ? (
          <div className="breaking-viewport">
            <div className="breaking-track">
              {[0, 1].map(copy => (
                <div
                  className="breaking-group"
                  key={copy}
                  aria-hidden={copy === 1}
                >
                  {breakingStories.map(story => (
                    <Link
                      key={`${copy}-${story.id}`}
                      href={`/news/${encodeURIComponent(
                        story.slug
                      )}`}
                      className="breaking-item"
                      tabIndex={copy === 1 ? -1 : undefined}
                    >
                      <span>{story.title_bn}</span>

                      <small>
                        {formatDate(story.published_at)}
                      </small>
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

      {/* MAIN CONTENT */}

      <main>

        {/* HERO SECTION */}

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
                href={`/news/${encodeURIComponent(
                  featured.slug
                )}`}
                style={{
                  color: "inherit",
                  textDecoration: "none",
                  display: "block"
                }}
              >
                <h1 style={{ cursor: "pointer" }}>
                  {featured.title_bn}
                </h1>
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
              <Link
                className="btn"
                href={`/news/${encodeURIComponent(
                  featured.slug
                )}`}
              >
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
                    backgroundPosition: "center"
                  }
                : undefined
            }
          >
            {!featured?.image_url && (
              <div>
                NEWS
                <br />
                BLOOM BD
              </div>
            )}
          </div>
        </section>

        {/* LATEST NEWS SECTION */}

        <section id="news">
          <div className="heading">
            <small>LATEST UPDATES</small>
            <h2>সর্বশেষ সংবাদ</h2>
          </div>

          {loading && (
            <p>সংবাদ লোড হচ্ছে...</p>
          )}

          {error && (
            <p role="alert">
              সংবাদ লোড করা যায়নি: {error}
            </p>
          )}

          {!loading && !error && stories.length === 0 && (
            <p>
              এখনো কোনো প্রকাশিত সংবাদ পাওয়া যায়নি।
            </p>
          )}

          <div className="grid">
            {stories.slice(0, 8).map((story, index) => (
              <article key={story.id}>
                <Link
                  href={`/news/${encodeURIComponent(
                    story.slug
                  )}`}
                  style={{
                    display: "block",
                    color: "inherit",
                    textDecoration: "none",
                    height: "100%"
                  }}
                >
                  <div
                    className={`art art${index % 4}`}
                    style={
                      story.image_url
                        ? {
                            backgroundImage: `url("${story.image_url}")`,
                            backgroundSize: "cover",
                            backgroundPosition: "center"
                          }
                        : undefined
                    }
                  >
                    <span>
                      {categoryLabel(story.category)}
                    </span>

                    {!story.image_url && "NEWS"}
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

        {/* SPECIAL COVERAGE */}

        <section className="sectors">
          <small>SPECIAL COVERAGE</small>

          <h2>
            <Link href="/category/agriculture-rural-economy">
              কৃষি ও গ্রামীণ অর্থনীতি
            </Link>
          </h2>

          <p>
            উৎপাদন, প্রযুক্তি, জলবায়ু ও গ্রামীণ অর্থনীতির সংবাদ।
          </p>

          <div className="sectorgrid">
            {[
              ["কৃষি / AGRICULTURE", "agriculture"],
              ["মৎস্য / FISHERIES", "fisheries"],
              ["প্রাণিসম্পদ / LIVESTOCK", "livestock"]
            ].map(([name, category]) => (
              <Link
                key={category}
                href="/category/agriculture-rural-economy"
                className="sector-category-link"
              >
                <b>
                  {name} ↗
                  <small>
                    {stories.filter(
                      story => story.category?.toLowerCase() === category
                    ).length}{" "}
                    টি সংবাদ
                  </small>
                </b>
              </Link>
            ))}
          </div>
        </section>

        {/* NEWSROOM SECTION */}

        <section className="lower">
          <div>
            <small>NEWSROOM</small>

            <h2>দেশ ও বিশ্ব</h2>

            {cats.map(category => {
              const count = stories.filter(story =>
                category.keys.includes(story.category?.toLowerCase())
              ).length;

              return (
                <Link
                  className="row"
                  key={category.slug}
                  href={`/category/${category.slug}`}
                >
                  {category.label}
                  <span>{count} টি সংবাদ　↗</span>
                </Link>
              );
            })}
          </div>

          <aside>
            <small>NEWS DESK</small>

            <h2>NEWSBLOOM BD</h2>

            <p>
              বাংলাদেশ ও বিশ্বের সর্বশেষ সংবাদ
            </p>



            <small>
              SEE BEYOND THE HEADLINES
            </small>
          </aside>
        </section>

      </main>

      {/* FOOTER */}

      <footer>
        <h2>NEWSBLOOM BD</h2>

        <b>
          SEE BEYOND THE HEADLINES
        </b>

        <p>
          আমাদের সম্পর্কে　|　যোগাযোগ　|　সম্পাদকীয় নীতিমালা
        </p>

        <small>
          © NEWSBLOOM BD. All rights reserved.
        </small>
      </footer>
    </>
  );
}
