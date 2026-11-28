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
  return categoryNames[category?.toLowerCase()] || category || "অন্যান্য";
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
      <main style={{ padding: 40 }}>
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

  // Get author information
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
    <main
      style={{
        maxWidth: 1000,
        margin: "0 auto",
        padding: "35px 24px 70px",
        color: "#193329",
      }}
    >
      {/* Back to homepage */}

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

      <header style={{ marginTop: 45 }}>
        <div
          style={{
            color: "#176044",
            fontSize: 15,
            fontWeight: 700,
            marginBottom: 18,
          }}
        >
          NEWS ORBIT · {category}
        </div>

        <span
          style={{
            display: "inline-block",
            background: "#e9f2eb",
            color: "#176044",
            padding: "7px 15px",
            fontSize: 14,
            marginBottom: 15,
          }}
        >
          {category}
        </span>

        <h1
          style={{
            fontSize: "clamp(30px, 5vw, 48px)",
            lineHeight: 1.45,
            fontWeight: 800,
            margin: "10px 0 20px",
            letterSpacing: "-0.5px",
          }}
        >
          {story.title_bn}
        </h1>

        {story.title_en && (
          <p
            style={{
              color: "#718078",
              fontSize: 17,
              marginBottom: 18,
            }}
          >
            {story.title_en}
          </p>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px 25px",
            color: "#718078",
            fontSize: 14,
            paddingBottom: 22,
            borderBottom: "1px solid #dce6df",
          }}
        >
          <span>প্রকাশিত: {date}</span>
          <span>প্রতিবেদক: {authorName}</span>
        </div>
      </header>

      {/* Featured Image */}

      {story.image_url && (
        <figure style={{ margin: "30px 0 35px" }}>
          <img
            src={story.image_url}
            alt={story.title_bn}
            style={{
              width: "100%",
              maxHeight: 560,
              objectFit: "cover",
              display: "block",
              borderRadius: 4,
            }}
          />

          <figcaption
            style={{
              color: "#718078",
              fontSize: 13,
              marginTop: 10,
            }}
          >
            ছবি: NEWS ORBIT
          </figcaption>
        </figure>
      )}

      {/* Article Excerpt */}

      {story.excerpt_bn && (
        <div
          style={{
            fontSize: 21,
            fontWeight: 600,
            lineHeight: 1.9,
            color: "#34483e",
            borderLeft: "4px solid #176044",
            padding: "10px 20px",
            margin: "25px 0 35px",
            background: "#f5f8f5",
          }}
        >
          {story.excerpt_bn}
        </div>
      )}

      {/* Full News Body */}

      <article
        style={{
          fontSize: 19,
          lineHeight: 2.1,
          color: "#293b32",
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          marginTop: 25,
        }}
      >
        {story.body_bn ||
          "এই সংবাদের বিস্তারিত তথ্য এখনো প্রকাশ করা হয়নি।"}
      </article>

      {/* English Version */}

      {story.body_en && (
        <section
          style={{
            marginTop: 45,
            paddingTop: 25,
            borderTop: "1px solid #dce6df",
          }}
        >
          <h2 style={{ fontSize: 22, marginBottom: 15 }}>
            English Version
          </h2>

          <p
            style={{
              fontSize: 17,
              lineHeight: 1.9,
              whiteSpace: "pre-wrap",
              color: "#34483e",
            }}
          >
            {story.body_en}
          </p>
        </section>
      )}

      {/* Footer */}

      <hr
        style={{
          margin: "50px 0 25px",
          border: 0,
          borderTop: "1px solid #dce6df",
        }}
      />

      <footer>
        <Link
          href="/"
          style={{
            color: "#176044",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          NEWS ORBIT · SEE BEYOND THE HEADLINES.
        </Link>
      </footer>
    </main>
  );
}
