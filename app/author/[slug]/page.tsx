import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.newsbloombd.com";

const authorTypes: Record<string, string> = {
  reporter: "প্রতিবেদক",
  contributor: "কন্ট্রিবিউটর",
  desk: "নিউজ ডেস্ক",
};

async function getAuthor(slug: string) {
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
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const author = await getAuthor(params.slug);

  if (!author) {
    return {
      title: "প্রোফাইল পাওয়া যায়নি",
      robots: { index: false, follow: false },
    };
  }

  const title = `${author.display_name} | NEWSBLOOM BD`;
  const description = author.bio ||
    `${author.display_name}-এর পরিচিতি ও প্রকাশিত সংবাদ।`;

  const url =
    `${SITE_URL}/author/${encodeURIComponent(author.slug)}`;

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

export default async function AuthorPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { page?: string };
}) {
  const author = await getAuthor(params.slug);

  if (!author) notFound();

  const supabase = getSupabase();
  if (!supabase) notFound();

  const pageSize = 12;
  const requestedPage = Number(searchParams.page || 1);

  const page = Number.isSafeInteger(requestedPage)
    && requestedPage > 0
    && requestedPage <= 100000
    ? requestedPage : 1;

  const start = (page - 1) * pageSize;

  const { data, count, error } = await supabase
    .from("stories")
    .select(
      "id,slug,title_bn,title_en,image_url,published_at,created_at,excerpt_bn",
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

  const stories = data || [];
  const total = count || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const profileUrl = `/author/${encodeURIComponent(author.slug)}`;

  const designation =
    authorTypes[author.author_type] || "লেখক";

  return (
    <main className="nb-author-page">

      <div className="nb-author-masthead">
        <Link href="/">
          <img
            src="/newsbloom-bd-logo.png"
            alt="NEWSBLOOM BD"
          />
        </Link>

        <Link href="/">প্রচ্ছদ</Link>
      </div>

      <div className="nb-author-breadcrumb">
        <Link href="/">প্রচ্ছদ</Link>
        <span> / লেখক / {author.display_name}</span>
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
            {designation}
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
                {total.toLocaleString("bn-BD")}
              </strong>
              <span>প্রকাশিত সংবাদ</span>
            </div>
          )}
        </div>
      </section>

      <section className="nb-author-news">
        <h2>প্রকাশিত সংবাদসমূহ</h2>

        {error ? (
          <p>সংবাদ লোড করা যাচ্ছে না। আবার চেষ্টা করুন।</p>
        ) : stories.length === 0 ? (
          <p>
            {page === 1
              ? "এখনো কোনো সংবাদ প্রকাশিত হয়নি।"
              : "এই পৃষ্ঠায় কোনো সংবাদ নেই।"}
          </p>
        ) : (
          <div className="nb-author-grid">
            {stories.map((story) => (
              <Link
                key={story.id}
                href={`/news/${encodeURIComponent(story.slug)}`}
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
                  <h3>{story.title_bn || story.title_en}</h3>

                  <time>
                    {formatDate(
                      story.published_at || story.created_at
                    )}
                  </time>

                  {story.excerpt_bn && (
                    <p>{story.excerpt_bn}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {!error && (totalPages > 1 || page > 1) && (
          <nav className="nb-author-pagination">
            {page > 1 && (
              <Link href={`${profileUrl}?page=${page - 1}`}>
                ← পূর্ববর্তী
              </Link>
            )}

            <span>
              {page.toLocaleString("bn-BD")} /
              {totalPages.toLocaleString("bn-BD")}
            </span>

            {page < totalPages && (
              <Link href={`${profileUrl}?page=${page + 1}`}>
                পরবর্তী →
              </Link>
            )}
          </nav>
        )}
      </section>

      <footer className="nb-author-footer">
        <Link href="/">
          NEWSBLOOM BD · SEE BEYOND THE HEADLINES
        </Link>
      </footer>

    </main>
  );
}
