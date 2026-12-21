import { toArticleSummary } from "@/lib/article-language";
import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/site-metadata";
import SiteLogo from "@/app/SiteLogo";
import Link from "next/link";
import { SponsoredBadge } from "../../SponsoredContent";
import ArticleLink from "../../ArticleLink";
import {
  LocalText,
  LocalDate,
  LocalNumber,
  LocalCategory,
  LanguageSwitch,
} from "../../Bilingual";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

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
    keys: ["agriculture", "fisheries", "livestock", "agriculture-rural-economy"],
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

const englishDescriptions: Record<string, string> = {
  national: "National news, government policies, administration and major events in Bangladesh.",
  politics: "News on Bangladesh politics, political parties, parliament and policymaking.",
  international: "Major global events, diplomacy and international news.",
  "agriculture-rural-economy": "News on agriculture, fisheries, livestock, food security, technology and the rural economy.",
  business: "Business, markets, industry, trade and economic news.",
  sports: "National and international sports, tournaments and sporting events.",
  entertainment: "Cinema, music, culture and entertainment news.",
  weather: "Weather forecasts, natural disasters and climate news.",
  science: "Science, innovation, research and technology news.",
  editorial: "Editorials, opinions and analytical articles.",
  jobs: "Job opportunities, recruitment notices, careers and employment news.",
  education: "Education, examinations, admissions, institutions and education policies.",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!Object.hasOwn(categoryConfig, slug)) return { title: "বিভাগ পাওয়া যায়নি", robots: { index: false, follow: false } };
  const category = categoryConfig[slug];
  return publicPageMetadata("/category/" + encodeURIComponent(slug), category.title, category.description);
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

export default async function CategoryPage(
  props: {
    params: Promise<{ slug: string }>;
  }
) {
  const params = await props.params;
  if (!Object.hasOwn(categoryConfig, params.slug)) notFound();
  const category = categoryConfig[params.slug];

  const supabase = getSupabase();

  if (!supabase) {
    return (
      <main className="category-page">
        <p><LocalText bn="ডেটাবেজ সংযোগ পাওয়া যাচ্ছে না।" en="Database connection unavailable." /></p>
      </main>
    );
  }

  const { data, error } = await supabase
    .from("stories")
    .select(
      "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,body_en,category,image_url,published_at,created_at,is_sponsored"
    )
    .eq("status", "published")
    .in("category", category.keys)
    .order("published_at", { ascending: false })
    .limit(40);

  if (error) {
    return (
      <main className="category-page">
        <p role="alert"><LocalText bn="সংবাদ লোড করা যায়নি।" en="Unable to load news. Please try again." /></p>
      </main>
    );
  }

  const stories = (data || []).map(toArticleSummary) as Story[];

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
        <Link href="/search">
          <LocalText
            bn="বাংলাদেশ সংস্করণ　⌕"
            en="Bangladesh Edition　⌕"
          />
        </Link>
      </header>

      <nav aria-label="প্রধান বিভাগ">
        <Link href="/"><LocalText bn="প্রচ্ছদ" en="Home" /></Link>
        {Object.entries(categoryConfig).map(([slug, item]) => (
          <Link href={`/category/${slug}`} key={slug}>
            <LocalCategory value={slug} bn={item.title} />
          </Link>
        ))}
      </nav>

      <main className="category-page">
        <div className="category-heading">
          <small>{category.english}</small>
          <h1><LocalCategory value={params.slug} bn={category.title} /></h1>
          <p>
            <LocalText
              bn={category.description}
              en={englishDescriptions[params.slug]}
            />
          </p>
          <span>
            <LocalNumber value={stories.length} />
            {" "}
            <LocalText bn="টি সংবাদ দেখানো হচ্ছে" en="articles shown" />
          </span>
        </div>

        {stories.length === 0 ? (
          <div className="category-empty">
            <h2><LocalText bn="এই বিভাগে এখনো কোনো প্রকাশিত সংবাদ নেই" en="No published news in this category yet" /></h2>
            <p><LocalText bn="নতুন সংবাদ প্রকাশিত হলে এখানে দেখা যাবে।" en="New articles will appear here when published." /></p>
            <Link href="/"><LocalText bn="প্রচ্ছদে ফিরে যান ↗" en="Back to Home ↗" /></Link>
          </div>
        ) : (
          <div className="category-grid">
            {stories.map((story) => (
              <article className="category-card" key={story.id}>
                <ArticleLink story={story}>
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
                    <small><LocalDate value={story.published_at || story.created_at} /></small>
                    <h2><SponsoredBadge sponsored={story.is_sponsored} /><LocalText bn={story.title_bn} en={story.title_en} /></h2>
                    {(story.excerpt_bn || story.excerpt_en) && (
                      <p>
                        <LocalText
                          bn={story.excerpt_bn || ""}
                          en={story.excerpt_en}
                        />
                      </p>
                    )}
                    <span><LocalText bn="বিস্তারিত পড়ুন ↗" en="Read More ↗" /></span>
                  </div>
                </ArticleLink>
              </article>
            ))}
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

