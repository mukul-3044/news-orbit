"use client";

import { toArticleSummary } from "@/lib/article-language";

import SiteLogo from "@/app/SiteLogo";

import Image from "next/image";
import Link from "next/link";
import ArticleLink from "./ArticleLink";
import { SponsoredBadge } from "./SponsoredContent";
import PublicAdBanner from "./ads/PublicAdBanner";
import type { PublicAds } from "@/lib/ad-types";
import { useLanguage } from "./LanguageProvider";
import styles from "./homepage.module.css";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

const cats = [
  { label: "জাতীয়", slug: "national", keys: ["national"] },
  { label: "রাজনীতি", slug: "politics", keys: ["politics"] },
  { label: "আন্তর্জাতিক", slug: "international", keys: ["international", "world"] },
  {
    label: "কৃষি ও গ্রামীণ অর্থনীতি",
    slug: "agriculture-rural-economy",
    keys: ["agriculture", "fisheries", "livestock", "agriculture-rural-economy"]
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

const englishCategories: Record<string, string> = {
  national: "National", politics: "Politics", international: "World", world: "World",
  agriculture: "Agriculture & Rural Economy", fisheries: "Agriculture & Rural Economy",
  livestock: "Agriculture & Rural Economy", "agriculture-rural-economy": "Agriculture & Rural Economy",
  business: "Business", sports: "Sports", entertainment: "Entertainment", weather: "Weather",
  science: "Science & Technology", technology: "Science & Technology", editorial: "Editorial",
  jobs: "Careers", education: "Education"
};

type Language = "bn" | "en";
function formatDate(date: string | null, lang: Language) {
  if (!date || Number.isNaN(new Date(date).getTime())) return lang === "bn" ? "সর্বশেষ" : "Latest";
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka"
  }).format(new Date(date));
}
function newsUrl(story: Story) { return `/news/${encodeURIComponent(story.slug)}`; }
function titleOf(story: Story, lang: Language) {
  return lang === "en" && story.title_en?.trim() ? story.title_en : story.title_bn;
}
function excerptOf(story: Story, lang: Language) {
  return lang === "en" ? story.excerpt_en?.trim() || story.excerpt_bn || "" : story.excerpt_bn || "";
}
function labelOf(category: string, lang: Language) {
  return lang === "en" ? englishCategories[category?.toLowerCase()] || category || "Other" : categoryLabel(category);
}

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

function Picture({story, lang, lead = false}: {story: Story; lang: Language; lead?: boolean}) {
  return <div className={styles.picture}>
    {story.image_url ? (
      canOptimizeImage(story.image_url) ? (
        <Image
          src={story.image_url}
          alt={titleOf(story, lang)}
          width={1200}
          height={675}
          sizes={lead
            ? "(max-width: 768px) 100vw, 720px"
            : "(max-width: 768px) 50vw, 360px"}
          priority={lead}
          quality={65}
          onError={e => {e.currentTarget.style.display = "none";}}
        />
      ) : (
        <img
          src={story.image_url}
          alt={titleOf(story, lang)}
          loading={lead ? "eager" : "lazy"}
          fetchPriority={lead ? "high" : "auto"}
          onError={e => {e.currentTarget.style.display = "none";}}
        />
      )
    ) : null}
    {!story.image_url && <span>NEWSBLOOM BD</span>}
  </div>;
}
function NewsCard({story, lang}: {story: Story; lang: Language}) {
  return <article className={styles.card}><ArticleLink story={story} language={lang}>
    <Picture story={story} lang={lang} />
    <div className={styles.meta}><span>{labelOf(story.category, lang)}</span><time dateTime={story.published_at || story.created_at}>{formatDate(story.published_at || story.created_at, lang)}</time></div>
    <h3><SponsoredBadge sponsored={story.is_sponsored} language={lang} />{titleOf(story, lang)}</h3>
    {excerptOf(story, lang) && <p>{excerptOf(story, lang)}</p>}
  </ArticleLink></article>;
}

function HeaderClock({ lang }: { lang: Language }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  const bnNumber = (n: number) =>
    n.toLocaleString("bn-BD", { useGrouping: false });

  const banglaDate = (date: Date) => {
    const bd = new Date(date.getTime() + 21600000);
    const y = bd.getUTCFullYear();
    const day = Date.UTC(y, bd.getUTCMonth(), bd.getUTCDate());
    const startYear = day >= Date.UTC(y, 3, 14) ? y : y - 1;
    let days = Math.floor((day - Date.UTC(startYear, 3, 14)) / 86400000);
    const nextYear = startYear + 1;
    const leap = nextYear % 4 === 0 && (nextYear % 100 !== 0 || nextYear % 400 === 0);
    const lengths = [31,31,31,31,31,31,30,30,30,30,leap ? 30 : 29,30];
    const months = ["বৈশাখ","জ্যৈষ্ঠ","আষাঢ়","শ্রাবণ","ভাদ্র","আশ্বিন","কার্তিক","অগ্রহায়ণ","পৌষ","মাঘ","ফাল্গুন","চৈত্র"];
    let month = 0;
    while (month < 11 && days >= lengths[month]) {
      days -= lengths[month];
      month++;
    }
    return `${bnNumber(days + 1)} ${months[month]} ${bnNumber(startYear - 593)} বঙ্গাব্দ`;
  };

  const today = now ? new Intl.DateTimeFormat(
    lang === "bn" ? "bn-BD" : "en-GB",
    { weekday: "long", day: "numeric", month: "long",
      year: "numeric", timeZone: "Asia/Dhaka" }
  ).format(now) : "";

  const liveTime = now ? new Intl.DateTimeFormat(
    lang === "bn" ? "bn-BD" : "en-GB",
    { hour: "numeric", minute: "2-digit", second: "2-digit",
      hour12: true, timeZone: "Asia/Dhaka" }
  ).format(now) : "";

  return <div className={styles.dateClock}>
        <span>{today}</span>
        <span>{now ? banglaDate(now) : ""}</span>
        <span>{liveTime}</span>
      </div>;
}

export default function Home({
  initialStories,
  initialError = "",
  initialAds = {},
}: {
  initialStories: Story[];
  initialError?: string;
  initialAds?: PublicAds;
}) {
  const stories = initialStories;

  const [popular, setPopular] = useState<{
    today: (Story & { viewCount: number })[];
    week: (Story & { viewCount: number })[];
    month: (Story & { viewCount: number })[];
  }>({ today: [], week: [], month: [] });

  const loading = false;
  const error = initialError;
  const [menuOpen, setMenuOpen] = useState(false);
  const { lang, setLang } = useLanguage();
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let active = true;

    async function loadPopular() {
      try {
        const supabase = getSupabase();
        if (!supabase) return;

        const [todayResult, weekResult, monthResult] =
          await Promise.all([
            supabase.rpc("get_most_read_news", {
              p_days: 1,
              p_limit: 5,
            }),
            supabase.rpc("get_most_read_news", {
              p_days: 7,
              p_limit: 5,
            }),
            supabase.rpc("get_most_read_news", {
              p_days: 30,
              p_limit: 5,
            }),
          ]);

        const rpcError =
          todayResult.error ||
          weekResult.error ||
          monthResult.error;

        if (rpcError) throw rpcError;

        const todayRows = (todayResult.data || []) as Array<{ slug: string; views: number }>;
        const weekRows = (weekResult.data || []) as Array<{ slug: string; views: number }>;
        const monthRows = (monthResult.data || []) as Array<{ slug: string; views: number }>;

        const allRows = todayRows.concat(weekRows, monthRows);

        const slugs = allRows
          .map(row => row.slug)
          .filter((slug, index, all) =>
            all.indexOf(slug) === index
          );

        if (!slugs.length) {
          if (active) {
            setPopular({ today: [], week: [], month: [] });
          }
          return;
        }

        const { data: articles, error } = await supabase
          .from("stories")
          .select(
            "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,body_en,category,image_url,status,is_breaking,published_at,created_at,is_sponsored"
          )
          .eq("status", "published")
          .in("slug", slugs);

        if (error) throw error;

        const articleMap = new Map(
          ((articles || []).map(toArticleSummary) as Story[]).map(story => [
            story.slug,
            story,
          ])
        );

        const buildList = (
          rows: Array<{ slug: string; views: number }>
        ) =>
          rows.flatMap(row => {
            const story = articleMap.get(row.slug);
            return story && !story.is_sponsored
              ? [{
                  ...story,
                  viewCount: Number(row.views) || 0,
                }]
              : [];
          });

        if (active) {
          setPopular({
            today: buildList(todayRows),
            week: buildList(weekRows),
            month: buildList(monthRows),
          });
        }
      } catch (err) {
        console.error("Popular news loading failed:", err);
      }
    }

    void loadPopular();

    return () => {
      active = false;
    };
  }, []);

  const t = (bn: string, en: string) => lang === "bn" ? bn : en;
  const editorialStories = stories.filter(story => !story.is_sponsored);
  const sponsoredStories = stories.filter(story => story.is_sponsored);
  const featured = editorialStories[0];
  const breaking = editorialStories.filter(story => story.is_breaking);
  const filtered = filter === "all" ? editorialStories : editorialStories.filter(story => cats.find(c => c.slug === filter)?.keys.includes(story.category?.toLowerCase()));
  return <div className={styles.home} lang={lang}>
    <div className={styles.topBar}><div className={styles.shell + " " + styles.topInner}>
      <HeaderClock lang={lang} />
      <Link href="/archive">{t("সংবাদ আর্কাইভ", "News archive")}</Link>
    </div></div>
    <header className={styles.header}><div className={styles.shell + " " + styles.headerInner}>
      <Link href="/" className={styles.logo} aria-label="NEWSBLOOM BD homepage"><SiteLogo alt="NEWSBLOOM BD — See beyond the headlines" /></Link>
      <div className={styles.headerActions}>
        <div className={styles.language} aria-label="Language"><button type="button" aria-pressed={lang === "bn"} onClick={() => setLang("bn")}>বাংলা</button><button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button></div>
        <Link href="/search" className={styles.search}><span aria-hidden="true">⌕</span> {t("সার্চ", "Search")}</Link>
        <button type="button" className={styles.menu} aria-expanded={menuOpen} aria-controls="nb-home-nav" onClick={() => setMenuOpen(open => !open)} aria-label={menuOpen ? t("মেনু বন্ধ করুন", "Close menu") : t("মেনু খুলুন", "Open menu")}><span aria-hidden="true">{menuOpen ? "×" : "☰"}</span></button>
      </div>
    </div></header>
    <nav id="nb-home-nav" className={`${styles.nav} ${menuOpen ? styles.open : ""}`} aria-label={t("প্রধান নেভিগেশন", "Main navigation")}><div className={styles.shell + " " + styles.navInner}>
      <Link href="/" onClick={() => setMenuOpen(false)}>{t("প্রচ্ছদ", "Home")}</Link>
      {cats.map(c => <Link href={`/category/${c.slug}`} key={c.slug} onClick={() => setMenuOpen(false)}>{t(c.label, labelOf(c.slug, "en"))}</Link>)}
      <Link href="/archive" onClick={() => setMenuOpen(false)}>{t("আর্কাইভ", "Archive")}</Link>
    </div></nav>
    <main className={styles.shell + " " + styles.main}>
      <section className={styles.breaking} aria-label={t("ব্রেকিং নিউজ", "Breaking news")}><b>{t("ব্রেকিং নিউজ", "BREAKING")}</b><div className={styles.ticker}>
        {breaking.length ? <div className={styles.track}>{[0,1].map(copy => <div className={styles.tickerGroup} key={copy} aria-hidden={copy === 1}>{breaking.map(story => <ArticleLink story={story} language={lang} key={story.id} tabIndex={copy === 1 ? -1 : undefined}>{titleOf(story,lang)}</ArticleLink>)}</div>)}</div> : <span>{t("সর্বশেষ সংবাদ ও গুরুত্বপূর্ণ আপডেট", "Latest news and important updates")}</span>}
      </div></section>
      <PublicAdBanner ad={initialAds.homepage_top} language={lang} />
      {error && <p role="alert" className={styles.notice}>{t("সংবাদ লোড করা যায়নি: ", "Unable to load news: ")}{error}</p>}
      {loading && <p role="status" className={styles.notice}>{t("সংবাদ লোড হচ্ছে…", "Loading news…")}</p>}
      {!loading && !error && !stories.length && <p className={styles.notice}>{t("এখনো কোনো প্রকাশিত সংবাদ নেই।", "No published articles yet.")}</p>}
      {featured && <section className={styles.hero} aria-label={t("প্রধান সংবাদ", "Top stories")}>
        <article className={styles.lead}><ArticleLink story={featured} language={lang}><Picture story={featured} lang={lang} lead/><div className={styles.leadText}><span className={styles.leadTag}>{labelOf(featured.category,lang)}</span><h1>{titleOf(featured,lang)}</h1>{excerptOf(featured,lang) && <p>{excerptOf(featured,lang)}</p>}<time dateTime={featured.published_at || featured.created_at}>{formatDate(featured.published_at || featured.created_at,lang)}</time></div></ArticleLink></article>
        <div className={styles.support}>{editorialStories.slice(1,5).map(story => <article key={story.id}><ArticleLink story={story} language={lang}><Picture story={story} lang={lang}/><div><span>{labelOf(story.category,lang)}</span><h2>{titleOf(story,lang)}</h2><time dateTime={story.published_at || story.created_at}>{formatDate(story.published_at || story.created_at,lang)}</time></div></ArticleLink></article>)}</div>
        <div className={styles.heroRail}>
        <aside className={styles.brief}><h2>{t("সংবাদ সংক্ষেপ", "News briefing")}</h2><ol>{editorialStories.slice(5,10).map(story => <li key={story.id}><ArticleLink story={story} language={lang}>{titleOf(story,lang)}</ArticleLink></li>)}</ol>{editorialStories.length <= 5 && <p>{t("আরও সংবাদ শিগগিরই", "More stories coming soon")}</p>}<Link className={styles.more} href="/archive">{t("সব সংবাদ", "All news")} →</Link></aside>
          <PublicAdBanner ad={initialAds.homepage_sidebar} language={lang} />
        </div>
      </section>}
      <section id="news" className={styles.section}><div className={styles.sectionHead}><h2>{t("সর্বশেষ সংবাদ", "Latest news")}</h2><Link href="/archive">{t("সব দেখুন", "View all")} →</Link></div>
        <div className={styles.filters} aria-label={t("বিভাগ নির্বাচন", "Filter by category")}><button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{t("সব", "All")}</button>{cats.map(c => <button key={c.slug} type="button" aria-pressed={filter === c.slug} onClick={() => setFilter(c.slug)}>{t(c.label,labelOf(c.slug,"en"))}</button>)}</div>
        <div className={styles.grid}>{filtered.slice(0,8).map(story => <NewsCard key={story.id} story={story} lang={lang}/>)}</div>
        {!loading && !error && filter !== "all" && !filtered.length && <p className={styles.notice}>{t("এই বিভাগে সাম্প্রতিক সংবাদ নেই।", "No recent stories in this category.")}</p>}
      </section>
      {stories.length > 0 && <PublicAdBanner ad={initialAds.homepage_feed} language={lang} />}

      {sponsoredStories.length > 0 && (
        <section className={styles.section + " " + styles.sponsoredSection}
          aria-label={t("স্পনসর্ড কনটেন্ট", "Sponsored Content")}>
          <div className={styles.sectionHead}>
            <h2>{t("স্পনসর্ড কনটেন্ট", "Sponsored Content")}</h2>
            <small>{t("অর্থপ্রদত্ত", "Paid promotion")}</small>
          </div>
          <div className={styles.grid}>
            {sponsoredStories.slice(0, 4).map(story => <NewsCard key={story.id} story={story} lang={lang} />)}
          </div>
        </section>
      )}

      {(popular.today.length > 0 ||
        popular.week.length > 0 ||
        popular.month.length > 0) && (
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2>{t("পাঠকপ্রিয় সংবাদ", "Most Read News")}</h2>
          </div>

          {(["today", "week", "month"] as const).map(period => {
            const headings = {
              today: t("আজকের সর্বাধিক পঠিত", "Most Read Today"),
              week: t("এই সপ্তাহের সর্বাধিক পঠিত", "Most Read This Week"),
              month: t("গত ৩০ দিনের সর্বাধিক পঠিত", "Most Read in Last 30 Days"),
            };

            return (
              <div key={period} style={{ marginTop: "24px" }}>
                <div className={styles.sectionHead}>
                  <h2>{headings[period]}</h2>
                </div>

                {popular[period].length > 0 ? (
                  <div className={styles.grid}>
                    {popular[period].map(story => (
                      <NewsCard
                        key={story.id}
                        story={story}
                        lang={lang}
                      />
                    ))}
                  </div>
                ) : (
                  <p className={styles.notice}>
                    {t("এখনো পর্যাপ্ত পাঠকসংখ্যা নেই।", "No popular articles yet.")}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}

      <section className={styles.rural}><div className={styles.sectionHead}><div><small>{t("বিশেষ সংবাদ", "SPECIAL COVERAGE")}</small><h2>{t("কৃষি ও গ্রামীণ অর্থনীতি", "Agriculture & Rural Economy")}</h2></div><Link href="/category/agriculture-rural-economy">{t("সব দেখুন", "View all")} →</Link></div><p>{t("উৎপাদন, প্রযুক্তি, জলবায়ু ও গ্রামীণ অর্থনীতির সংবাদ।", "Production, technology, climate and rural economy.")}</p><div className={styles.ruralLinks}>{[["কৃষি","Agriculture","agriculture"],["মৎস্য","Fisheries","fisheries"],["প্রাণিসম্পদ","Livestock","livestock"]].map(([bn,en,key]) => <Link key={key} href="/category/agriculture-rural-economy">{t(bn,en)} <span>↗</span></Link>)}</div><div className={styles.grid}>{editorialStories.filter(s => ["agriculture","fisheries","livestock","agriculture-rural-economy"].includes(s.category?.toLowerCase())).slice(0,4).map(story => <NewsCard key={story.id} story={story} lang={lang}/>)}</div></section>
      {cats.filter(c => c.slug !== "agriculture-rural-economy").map(c => { const items = editorialStories.filter(s => c.keys.includes(s.category?.toLowerCase())).slice(0,4); return items.length ? <section key={c.slug} className={styles.section}><div className={styles.sectionHead}><h2>{t(c.label,labelOf(c.slug,"en"))}</h2><Link href={`/category/${c.slug}`}>{t("সব দেখুন", "View all")} →</Link></div><div className={styles.grid}>{items.map(story => <NewsCard key={story.id} story={story} lang={lang}/>)}</div></section> : null;})}
      <section className={styles.directory}><h2>{t("দেশ ও বিশ্ব", "Explore the newsroom")}</h2><div>{cats.map(c => <Link key={c.slug} href={`/category/${c.slug}`}>{t(c.label,labelOf(c.slug,"en"))} <span>↗</span></Link>)}</div></section>
    </main>
    <footer className={styles.footer}><div className={styles.shell + " " + styles.footerInner}><div><strong>NEWSBLOOM BD</strong><p>SEE BEYOND THE HEADLINES</p><small>© NEWSBLOOM BD. All rights reserved.</small></div><div><Link href="/">{t("প্রচ্ছদ", "Home")}</Link><Link href="/search">{t("সার্চ", "Search")}</Link><Link href="/archive">{t("সংবাদ আর্কাইভ", "Archive")}</Link></div></div><div className="nb-footer-links">
      <Link href="/about">{t("আমাদের সম্পর্কে", "About Us")}</Link>
      <Link href="/contact">{t("যোগাযোগ", "Contact")}</Link>
      <Link href="/editorial-policy">{t("সম্পাদকীয় নীতিমালা", "Editorial Policy")}</Link>
      <Link href="/privacy">{t("গোপনীয়তা নীতি", "Privacy Policy")}</Link>
    </div></footer>
  </div>;
}
