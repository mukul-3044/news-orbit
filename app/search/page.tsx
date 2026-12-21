import { toArticleSummary } from "@/lib/article-language";
import type { Metadata } from "next";
import SiteLogo from "@/app/SiteLogo";
import Link from "next/link";
import { SponsoredBadge } from "../SponsoredContent";
import ArticleLink from "../ArticleLink";
import {
  LocalText,
  LocalDate,
  LocalNumber,
  LocalCategory,
  LanguageSwitch,
} from "../Bilingual";
import SearchFields from "./SearchFields";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "সংবাদ অনুসন্ধান | News Search",
  description: "NEWSBLOOM BD-এর প্রকাশিত সংবাদ খুঁজুন।",
  robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
};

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
  if (!value) return "সর্বশেষ";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "সর্বশেষ";
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function safeSearchTerm(value: string) {
  // Keep letters, numbers, spaces and hyphens to avoid PostgREST filter syntax.
  return value
    .replace(/[(),.*%\\'"]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export default async function SearchPage(
  props: {
    searchParams: Promise<{ q?: string | string[]; category?: string | string[]; page?: string | string[] }>;
  }
) {
  const searchParams = await props.searchParams;
  const single = (value: string | string[] | undefined) => typeof value === "string" ? value : value?.[0] || "";
  const query = safeSearchTerm(single(searchParams.q));
  const requestedCategory = single(searchParams.category);
  const selectedCategory = categories.some(category => category.value === requestedCategory) ? requestedCategory : "";
  const requestedPage = Number(single(searchParams.page) || "1");
  const currentPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100000 ? requestedPage : 1;
  const pageSize = 12;

  let stories: Story[] = [];
  let totalCount = 0;
  let errorMessage = "";

  if (query) {
    const supabase = getSupabase();

    if (!supabase) {
      errorMessage = "Database connection unavailable.";
    } else {
      let request = supabase
        .from("stories")
        .select(
          "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,body_en,category,image_url,published_at,created_at,is_sponsored",
          { count: "exact" }
        )
        .eq("status", "published")
        .or(
          `title_bn.ilike.%${query}%,title_en.ilike.%${query}%,excerpt_bn.ilike.%${query}%,excerpt_en.ilike.%${query}%`
        );

      if (selectedCategory) {
        const values = categoryValues[selectedCategory] || [selectedCategory];
        request = request.in("category", values);
      }

      const from = (currentPage - 1) * pageSize;
      const { data, error, count } = await request
        .order("published_at", { ascending: false })
        .range(from, from + pageSize - 1);

      if (error) {
        errorMessage = error.message;
      } else {
        stories = (data || []).map(toArticleSummary) as Story[];
        totalCount = count || 0;
      }
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  function pageHref(page: number) {
    const params = new URLSearchParams();
    params.set("q", query);
    if (selectedCategory) params.set("category", selectedCategory);
    params.set("page", String(page));
    return `/search?${params.toString()}`;
  }

  return (
    <>
      <div className="top">
        <LocalText bn="বাংলাদেশ ও বিশ্বের সংবাদ" en="Bangladesh & World News" />
        <LanguageSwitch />
      </div>

      <header>
        <Link href="/" className="site-logo" aria-label="NEWSBLOOM BD Home">
          <SiteLogo alt="NEWSBLOOM BD" />
        </Link>
        <Link className="search-home-link" href="/"><LocalText bn="প্রচ্ছদে ফিরুন" en="Back to Home" /></Link>
      </header>

      <nav aria-label="প্রধান বিভাগ">
        <Link href="/"><LocalText bn="প্রচ্ছদ" en="Home" /></Link>
        {categories.slice(1).map((item) => (
          <Link
            href={`/category/${item.value}`}
            key={item.value}
          >
            <LocalCategory value={item.value} bn={item.label} />
          </Link>
        ))}
      </nav>

      <main className="search-page">
        <div className="search-page-heading">
          <small>NEWSBLOOM BD SEARCH</small>
          <h1><LocalText bn="সংবাদ খুঁজুন" en="Search News" /></h1>
          <p><LocalText bn="বাংলা বা ইংরেজি শিরোনাম এবং সংক্ষিপ্ত বিবরণ দিয়ে সংবাদ খুঁজুন।" en="Search news using Bangla or English headlines and summaries." /></p>
        </div>

        <SearchFields
          query={query}
          selectedCategory={selectedCategory}
          categories={categories}
        />

        {query ? (
          <>
            <div className="search-results-heading">
              <h2><LocalText bn="সার্চের ফলাফল" en="Search Results" /></h2>
              <span>
                “{query}” — <LocalNumber value={totalCount} /> <LocalText bn="টি সংবাদ" en="articles" />
              </span>
            </div>

            {errorMessage ? (
              <p className="search-message" role="alert">
                <LocalText bn="সার্চ করা যায়নি।" en="Search failed. Please try again." />
              </p>
            ) : stories.length === 0 ? (
              <div className="search-empty">
                <h2><LocalText bn="কোনো সংবাদ পাওয়া যায়নি" en="No news found" /></h2>
                <p><LocalText bn="বানান যাচাই করুন অথবা অন্য শব্দ দিয়ে আবার চেষ্টা করুন।" en="Check your spelling or try another keyword." /></p>
                <Link href="/"><LocalText bn="প্রচ্ছদে ফিরে যান ↗" en="Back to Home ↗" /></Link>
              </div>
            ) : (
              <>
                <div className="search-results-grid">
                  {stories.map((story) => (
                    <article className="search-result-card" key={story.id}>
                      <ArticleLink story={story}>
                        {story.image_url ? (
                          <img
                            className="search-result-image"
                            src={story.image_url}
                            alt={story.title_bn}
                          />
                        ) : (
                          <div className="search-result-placeholder">
                            NEWSBLOOM BD
                          </div>
                        )}
                        <div className="search-result-content">
                          <small>
                            <LocalCategory value={story.category} bn={categoryLabel(story.category)} /> · <LocalDate value={story.published_at || story.created_at} />
                          </small>
                          <h3><SponsoredBadge sponsored={story.is_sponsored} /><LocalText bn={story.title_bn} en={story.title_en} /></h3>
                          
                          {(story.excerpt_bn || story.excerpt_en) && (
          <p><LocalText bn={story.excerpt_bn || ""} en={story.excerpt_en} /></p>
        )}
                          <b><LocalText bn="বিস্তারিত পড়ুন ↗" en="Read More ↗" /></b>
                        </div>
                      </ArticleLink>
                    </article>
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="search-pagination">
                    {currentPage > 1 && (
                      <Link href={pageHref(currentPage - 1)}><LocalText bn="← আগের পৃষ্ঠা" en="← Previous" /></Link>
                    )}
                    <span>
                      <LocalText bn="পৃষ্ঠা" en="Page" /> <LocalNumber value={currentPage} /> / <LocalNumber value={totalPages} />
                    </span>
                    {currentPage < totalPages && (
                      <Link href={pageHref(currentPage + 1)}><LocalText bn="পরের পৃষ্ঠা →" en="Next →" /></Link>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <div className="search-empty search-initial">
            <h2><LocalText bn="আপনার প্রয়োজনীয় সংবাদ খুঁজুন" en="Find the news you need" /></h2>
            <p><LocalText bn="সার্চ বক্সে বাংলা অথবা ইংরেজিতে একটি শব্দ লিখুন। চাইলে বিভাগও নির্বাচন করতে পারেন।" en="Enter a Bangla or English keyword and optionally select a category." /></p>
          </div>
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
