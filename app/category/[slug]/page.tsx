import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export const revalidate = 60;

type Story = {
  id: string;
  slug: string;
  title_bn: string;
  excerpt_bn: string | null;
  category: string;
  image_url: string | null;
  published_at: string | null;
  created_at: string;
};

const categoryConfig: Record<
  string,
  { title: string; english: string; description: string; keys: string[] }
> = {
  national: {
    title: "জাতীয়",
    english: "NATIONAL",
    description: "বাংলাদেশের জাতীয় খবর, নীতি, প্রশাসন ও গুরুত্বপূর্ণ ঘটনাবলি।",
    keys: ["national"],
  },
  politics: {
    title: "রাজনীতি",
    english: "POLITICS",
    description: "বাংলাদেশের রাজনীতি, রাজনৈতিক দল, সংসদ ও নীতিনির্ধারণের খবর।",
    keys: ["politics"],
  },
  international: {
    title: "আন্তর্জাতিক",
    english: "INTERNATIONAL",
    description: "বিশ্বের গুরুত্বপূর্ণ ঘটনা, কূটনীতি ও আন্তর্জাতিক সংবাদ।",
    keys: ["international", "world"],
  },
  "agriculture-rural-economy": {
    title: "কৃষি ও গ্রামীণ অর্থনীতি",
    english: "AGRICULTURE & RURAL ECONOMY",
    description:
      "কৃষি, মৎস্য, প্রাণিসম্পদ, খাদ্য নিরাপত্তা, প্রযুক্তি ও গ্রামীণ অর্থনীতির সংবাদ।",
    keys: ["agriculture", "fisheries", "livestock"],
  },
  business: {
    title: "ব্যবসা-বাণিজ্য",
    english: "BUSINESS",
    description: "দেশের ব্যবসা, বাজার, শিল্প, বাণিজ্য ও অর্থনীতির খবর।",
    keys: ["business"],
  },
  sports: {
    title: "খেলাধুলা",
    english: "SPORTS",
    description: "দেশ-বিদেশের খেলাধুলা, টুর্নামেন্ট ও ক্রীড়াঙ্গনের খবর।",
    keys: ["sports"],
  },
  entertainment: {
    title: "বিনোদন",
    english: "ENTERTAINMENT",
    description: "চলচ্চিত্র, সংগীত, সংস্কৃতি ও বিনোদন জগতের খবর।",
    keys: ["entertainment"],
  },
  weather: {
    title: "আবহাওয়া",
    english: "WEATHER",
    description: "আবহাওয়া, পূর্বাভাস, দুর্যোগ ও জলবায়ু সম্পর্কিত সংবাদ।",
    keys: ["weather"],
  },
  science: {
    title: "বিজ্ঞান ও প্রযুক্তি",
    english: "SCIENCE & TECHNOLOGY",
    description: "বিজ্ঞান, উদ্ভাবন, গবেষণা ও প্রযুক্তির খবর।",
    keys: ["science", "technology"],
  },
  editorial: {
    title: "সম্পাদকীয়",
    english: "EDITORIAL",
    description: "সম্পাদকীয়, মতামত ও বিশ্লেষণধর্মী লেখা।",
    keys: ["editorial"],
  },
  jobs: {
    title: "চাকরি ও ক্যারিয়ার",
    english: "JOBS & CAREER",
    description: "চাকরির খবর, নিয়োগ বিজ্ঞপ্তি, ক্যারিয়ার ও কর্মসংস্থানের তথ্য।",
    keys: ["jobs"],
  },
  education: {
    title: "শিক্ষা",
    english: "EDUCATION",
    description: "শিক্ষা, পরীক্ষা, ভর্তি, শিক্ষাপ্রতিষ্ঠান ও শিক্ষানীতির খবর।",
    keys: ["education"],
  },
};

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

export default async function CategoryPage({
  params,
}: {
  params: { slug: string };
}) {
  const category = categoryConfig[params.slug];

  if (!category) notFound();

  const supabase = getSupabase();

  if (!supabase) {
    return (
      <main className="category-page">
        <p>Database connection unavailable.</p>
      </main>
    );
  }

  const { data, error } = await supabase
    .from("stories")
    .select(
      "id,slug,title_bn,excerpt_bn,category,image_url,published_at,created_at"
    )
    .eq("status", "published")
    .in("category", category.keys)
    .order("published_at", { ascending: false })
    .limit(40);

  if (error) {
    return (
      <main className="category-page">
        <p role="alert">সংবাদ লোড করা যায়নি: {error.message}</p>
      </main>
    );
  }

  const stories = (data || []) as Story[];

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
        {Object.entries(categoryConfig).map(([slug, item]) => (
          <Link href={`/category/${slug}`} key={slug}>
            {item.title}
          </Link>
        ))}
      </nav>

      <main className="category-page">
        <div className="category-heading">
          <small>{category.english}</small>
          <h1>{category.title}</h1>
          <p>{category.description}</p>
          <span>{stories.length} টি প্রকাশিত সংবাদ</span>
        </div>

        {stories.length === 0 ? (
          <div className="category-empty">
            <h2>এই বিভাগে এখনো কোনো প্রকাশিত সংবাদ নেই</h2>
            <p>নতুন সংবাদ প্রকাশিত হলে এখানে দেখা যাবে।</p>
            <Link href="/">প্রচ্ছদে ফিরে যান ↗</Link>
          </div>
        ) : (
          <div className="category-grid">
            {stories.map((story) => (
              <article className="category-card" key={story.id}>
                <Link href={`/news/${encodeURIComponent(story.slug)}`}>
                  {story.image_url ? (
                    <img
                      className="category-card-image"
                      src={story.image_url}
                      alt={story.title_bn}
                    />
                  ) : (
                    <div className="category-card-placeholder">
                      <b>NEWSBLOOM BD</b>
                      <small>SEE BEYOND THE HEADLINES</small>
                    </div>
                  )}
                  <div className="category-card-content">
                    <small>{formatDate(story.published_at)}</small>
                    <h2>{story.title_bn}</h2>
                    {story.excerpt_bn && <p>{story.excerpt_bn}</p>}
                    <span>বিস্তারিত পড়ুন ↗</span>
                  </div>
                </Link>
              </article>
            ))}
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

