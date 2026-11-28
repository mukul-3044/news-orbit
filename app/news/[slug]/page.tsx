import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export const revalidate = 60;

const categoryNames: Record<string, string> = {
  national: "জাতীয়",
  international: "আন্তর্জাতিক",
  agriculture: "কৃষি",
  fisheries: "মৎস্য",
  livestock: "প্রাণিসম্পদ",
  business: "ব্যবসা-বাণিজ্য",
  sports: "খেলাধুলা",
  entertainment: "বিনোদন",
  weather: "আবহাওয়া",
  science: "বিজ্ঞান ও প্রযুক্তি",
  technology: "বিজ্ঞান ও প্রযুক্তি",
};

function categoryLabel(category: string) {
  return (
    categoryNames[category?.toLowerCase()] ||
    category ||
    "অন্যান্য"
  );
}

function formatDate(date: string | null) {
  if (!date) return "তারিখ পাওয়া যায়নি";

  return new Date(date).toLocaleDateString("bn-BD", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function NewsArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = getSupabase();

  if (!supabase) {
    return (
      <main className="article-page">
        Database connection unavailable.
      </main>
    );
  }

  const { data: story, error } = await supabase
    .from("stories")
    .select(
      "id, slug, title_bn, title_en, excerpt_bn, body_bn, body_en, category, image_url, author_id, published_at, created_at"
    )
    .eq("slug", params.slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !story) {
    notFound();
  }

  // Author information

  let authorName = "NEWS ORBIT ডেস্ক";

  if (story.author_id) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", story.author_id)
      .maybeSingle();

    if (profile?.full_name) {
      authorName = profile.full_name;
    }
  }

  const date = formatDate(
    story.published_at || story.created_at
  );

  const category = categoryLabel(story.category);

  return (
    <main className="article-page">

      {/* Back to Homepage */}

      <Link
        href="/"
        style={{
          color: "#176044",
          textDecoration: "none",
          fontSize: 16,
        }}
      >
        ← প্রচ্ছদে ফিরে যান
      </Link>

      {/* Article Header */}

      <div className="article-header">

        <div className="article-brand">
          NEWS ORBIT · {category}
        </div>

        <span className="article-category">
          {category}
        </span>

        <h1>{story.title_bn}</h1>

        {story.title_en && (
          <p className="article-title-en">
            {story.title_en}
          </p>
        )}

        <div className="article-meta">
          <span>প্রকাশিত: {date}</span>
          <span>প্রতিবেদক: {authorName}</span>
        </div>

      </div>

      {/* Featured Image */}

      {story.image_url ? (
        <figure className="article-image">
          <img
            src={story.image_url}
            alt={story.title_bn}
          />
          <figcaption>
            ছবি: NEWS ORBIT
          </figcaption>
        </figure>
      ) : (
        <div className="article-image-placeholder">
          NEWS ORBIT
        </div>
      )}

      {/* News Summary */}

      {story.excerpt_bn && (
        <div className="article-excerpt">
          {story.excerpt_bn}
        </div>
      )}

      {/* Full Bengali Article */}

      <div className="article-body">
        {story.body_bn ||
          "এই সংবাদের বিস্তারিত তথ্য এখনো প্রকাশ করা হয়নি।"}
      </div>

      {/* English Article */}

      {story.body_en && (
        <section className="article-english">

          <h2>English Version</h2>

          <p>{story.body_en}</p>

        </section>
      )}

      {/* Article Footer */}

      <div className="article-footer">
        <Link href="/">
          NEWS ORBIT · SEE BEYOND THE HEADLINES.
        </Link>
      </div>

    </main>
  );
}
