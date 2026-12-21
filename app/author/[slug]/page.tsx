import { toArticleSummary } from "@/lib/article-language";
import { cache } from "react";
import SiteLogo from "@/app/SiteLogo";
import type { Metadata } from "next";
import Link from "next/link";
import { SponsoredBadge } from "../../SponsoredContent";
import ArticleLink from "../../ArticleLink";
import {
  LocalText,
  LocalDate,
  LocalNumber,
  LanguageSwitch,
} from "../../Bilingual";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.newsbloombd.com";

const authorTypes: Record<string, string> = {
  reporter: "প্রতিবেদক",
  contributor: "কন্ট্রিবিউটর",
  desk: "নিউজ ডেস্ক",
};

const getAuthor = cache(async (slug: string) => {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("authors")
    .select("id,display_name,slug,author_type,bio,avatar_url,is_active")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data) return null;

  return data;
});

function pageNumber(value: string | string[] | undefined) {
  const page = Number(typeof value === "string" ? value : value?.[0] || 1);
  return Number.isSafeInteger(page) && page > 0 && page <= 100000 ? page : 1;
}

export async function generateMetadata(
  props: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ page?: string | string[] }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const author = await getAuthor(params.slug);

  if (!author) {
    return {
      title: "প্রোফাইল পাওয়া যায়নি",
      robots: { index: false, follow: false },
    };
  }

  const page = pageNumber((await props.searchParams).page);
  const title = page > 1 ? `${author.display_name} — পৃষ্ঠা ${page}` : author.display_name;
  const description = author.bio ||
    `${author.display_name}-এর পরিচিতি ও প্রকাশিত সংবাদ।`;

  const url =
    `${SITE_URL}/author/${encodeURIComponent(author.slug)}` + (page > 1 ? `?page=${page}` : "");

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: author.avatar_url
        ? [{ url: author.avatar_url }]
        : undefined,
    },
  };
}

function formatDate(date: string | null) {
  if (!date) return "";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";

  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(parsed);
}

export default async function AuthorPage(
  props: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ page?: string | string[] }>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const author = await getAuthor(params.slug);

  if (!author) notFound();

  const supabase = getSupabase();
  if (!supabase) notFound();

  const pageSize = 12;
  const page = pageNumber(searchParams.page);

  const start = (page - 1) * pageSize;

  const { data, count, error } = await supabase
    .from("stories")
    .select(
      "id,slug,title_bn,title_en,image_url,published_at,created_at,excerpt_bn,excerpt_en,body_en,is_sponsored",
      { count: "exact" }
    )
    .eq("byline_author_id", author.id)
    .eq("status", "published")
    .order("published_at", {
      ascending: false,
      nullsFirst: false,
    })
    .order("created_at", { ascending: false })
    .range(start, start + pageSize - 1);

  const stories = (data || []).map(toArticleSummary);
  const total = count || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const profileUrl = `/author/${encodeURIComponent(author.slug)}`;

  const designation =
    authorTypes[author.author_type] || "লেখক";

  return (
    <main className="nb-author-page">

      <div className="nb-author-masthead">
        <Link href="/">
          <SiteLogo alt="NEWSBLOOM BD" />
        </Link>

        <Link href="/"><LocalText bn="প্রচ্ছদ" en="Home" /></Link>
      </div>

      <div className="nb-author-language-row">
        <LanguageSwitch />
      </div>

      <div className="nb-author-breadcrumb">
        <Link href="/"><LocalText bn="প্রচ্ছদ" en="Home" /></Link>
        <span> / <LocalText bn="লেখক" en="Author" /> / {author.display_name}</span>
      </div>

      <section className="nb-author-profile">

        <div className="nb-author-avatar">
          {author.avatar_url ? (
            <img
              src={author.avatar_url}
              alt={author.display_name}
            />
          ) : (
            <span>
              {author.display_name.trim().charAt(0) || "N"}
            </span>
          )}
        </div>

        <div className="nb-author-info">
          <span className="nb-author-designation">
            <LocalText
              bn={designation}
              en={
                author.author_type === "desk"
                  ? "News Desk"
                  : author.author_type === "contributor"
                  ? "Contributor"
                  : author.author_type === "reporter"
                  ? "Reporter"
                  : "Author"
              }
            />
          </span>

          <h1>{author.display_name}</h1>

          <p className="nb-author-brand">
            NEWSBLOOM BD
          </p>

          {author.bio && (
            <p className="nb-author-bio">
              {author.bio}
            </p>
          )}

          {!error && (
            <div className="nb-author-count">
              <strong>
                <LocalNumber value={total} />
              </strong>
              <span><LocalText bn="প্রকাশিত সংবাদ" en="Published News" /></span>
            </div>
          )}
        </div>
      </section>

      <section className="nb-author-news">
        <h2><LocalText bn="প্রকাশিত সংবাদসমূহ" en="Published Articles" /></h2>

        {error ? (
          <p><LocalText bn="সংবাদ লোড করা যাচ্ছে না। আবার চেষ্টা করুন।" en="Unable to load news. Please try again." /></p>
        ) : stories.length === 0 ? (
          <p>
            <LocalText
              bn={page === 1 ? "এখনো কোনো সংবাদ প্রকাশিত হয়নি।" : "এই পৃষ্ঠায় কোনো সংবাদ নেই।"}
              en={page === 1 ? "No articles published yet." : "No articles on this page."}
            />
          </p>
        ) : (
          <div className="nb-author-grid">
            {stories.map((story) => (
              <ArticleLink
                key={story.id}
                story={story}
                className="nb-author-card"
              >
                {story.image_url ? (
                  <img
                    src={story.image_url}
                    alt={story.title_bn || story.title_en || ""}
                    loading="lazy"
                  />
                ) : (
                  <div className="nb-author-placeholder">
                    NEWSBLOOM BD
                  </div>
                )}

                <div className="nb-author-card-content">
                  <h3>
                    <SponsoredBadge sponsored={story.is_sponsored} /><LocalText bn={story.title_bn || story.title_en || ""} en={story.title_en} />
                  </h3>

                  <time>
                    <LocalDate value={story.published_at || story.created_at} />
                  </time>

                  {(story.excerpt_bn || story.excerpt_en) && (
                    <p>
                      <LocalText bn={story.excerpt_bn || ""} en={story.excerpt_en} />
                    </p>
                  )}
                </div>
              </ArticleLink>
            ))}
          </div>
        )}

        {!error && (totalPages > 1 || page > 1) && (
          <nav className="nb-author-pagination">
            {page > 1 && (
              <Link href={`${profileUrl}?page=${page - 1}`}>
                <LocalText bn="← পূর্ববর্তী" en="← Previous" />
              </Link>
            )}

            <span>
              <LocalNumber value={page} /> /
              <LocalNumber value={totalPages} />
            </span>

            {page < totalPages && (
              <Link href={`${profileUrl}?page=${page + 1}`}>
                <LocalText bn="পরবর্তী →" en="Next →" />
              </Link>
            )}
          </nav>
        )}
      </section>

      <footer className="nb-author-footer">
        <Link href="/">
          NEWSBLOOM BD · SEE BEYOND THE HEADLINES
        </Link>
      
        <div className="nb-footer-links">
          <Link href="/about"><LocalText bn="আমাদের সম্পর্কে" en="About Us" /></Link>
          <Link href="/contact"><LocalText bn="যোগাযোগ" en="Contact" /></Link>
          <Link href="/editorial-policy"><LocalText bn="সম্পাদকীয় নীতিমালা" en="Editorial Policy" /></Link>
          <Link href="/privacy"><LocalText bn="গোপনীয়তা নীতি" en="Privacy Policy" /></Link>
        </div>
      </footer>

    </main>
  );
}
