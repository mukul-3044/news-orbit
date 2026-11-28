import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

export const revalidate = 60;

type Story = {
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
  "agriculture-rural-economy": ["agriculture", "fisheries", "livestock"],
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

export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string; category?: string; page?: string };
}) {
  const query = safeSearchTerm(searchParams.q || "");
  const selectedCategory = searchParams.category || "";
  const requestedPage = Number.parseInt(searchParams.page || "1", 10);
  const currentPage = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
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
          "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,category,image_url,published_at,created_at",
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
        stories = (data || []) as Story[];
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
        বাংলাদেশ ও বিশ্বের সংবাদ
        <span>বাংলা | English</span>
      </div>

      <header>
        <Link href="/" className="site-logo" aria-label="NEWSBLOOM BD Home">
          <img src="/newsbloom-bd-logo.png" alt="NEWSBLOOM BD" />
        </Link>
        <Link className="search-home-link" href="/">প্রচ্ছদে ফিরুন</Link>
      </header>

      <nav aria-label="প্রধান বিভাগ">
        <Link href="/">প্রচ্ছদ</Link>
        {categories.slice(1).map((item) => (
          <Link
            href={`/category/${item.value}`}
            key={item.value}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <main className="search-page">
        <div className="search-page-heading">
          <small>NEWSBLOOM BD SEARCH</small>
          <h1>সংবাদ খুঁজুন</h1>
          <p>বাংলা বা ইংরেজি শিরোনাম এবং সংক্ষিপ্ত বিবরণ দিয়ে সংবাদ খুঁজুন।</p>
        </div>

        <form action="/search" method="get" className="search-form">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="যে সংবাদটি খুঁজছেন লিখুন..."
            aria-label="সংবাদ খুঁজুন"
            required
          />
          <select
            name="category"
            defaultValue={selectedCategory}
            aria-label="বিভাগ নির্বাচন করুন"
          >
            {categories.map((item) => (
              <option key={item.value || "all"} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button type="submit">সার্চ করুন</button>
        </form>

        {query ? (
          <>
            <div className="search-results-heading">
              <h2>সার্চের ফলাফল</h2>
              <span>
                “{query}” — {totalCount.toLocaleString("bn-BD")} টি সংবাদ
              </span>
            </div>

            {errorMessage ? (
              <p className="search-message" role="alert">
                সার্চ করা যায়নি: {errorMessage}
              </p>
            ) : stories.length === 0 ? (
              <div className="search-empty">
                <h2>কোনো সংবাদ পাওয়া যায়নি</h2>
                <p>বানান যাচাই করুন অথবা অন্য শব্দ দিয়ে আবার চেষ্টা করুন।</p>
                <Link href="/">প্রচ্ছদে ফিরে যান ↗</Link>
              </div>
            ) : (
              <>
                <div className="search-results-grid">
                  {stories.map((story) => (
                    <article className="search-result-card" key={story.id}>
                      <Link href={`/news/${encodeURIComponent(story.slug)}`}>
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
                            {categoryLabel(story.category)} · {formatDate(story.published_at)}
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

                {totalPages > 1 && (
                  <div className="search-pagination">
                    {currentPage > 1 && (
                      <Link href={pageHref(currentPage - 1)}>← আগের পৃষ্ঠা</Link>
                    )}
                    <span>
                      পৃষ্ঠা {currentPage.toLocaleString("bn-BD")} / {totalPages.toLocaleString("bn-BD")}
                    </span>
                    {currentPage < totalPages && (
                      <Link href={pageHref(currentPage + 1)}>পরের পৃষ্ঠা →</Link>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <div className="search-empty search-initial">
            <h2>আপনার প্রয়োজনীয় সংবাদ খুঁজুন</h2>
            <p>সার্চ বক্সে বাংলা অথবা ইংরেজিতে একটি শব্দ লিখুন। চাইলে বিভাগও নির্বাচন করতে পারেন।</p>
          </div>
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
