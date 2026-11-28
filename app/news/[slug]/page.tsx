import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export const revalidate = 60;

export default async function NewsArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = getSupabase();

  if (!supabase) {
    return <main style={{ padding: 40 }}>Database connection unavailable.</main>;
  }

  const { data: story, error } = await supabase
    .from("stories")
    .select(
      "id, slug, title_bn, title_en, excerpt_bn, body_bn, category, image_url, published_at, created_at"
    )
    .eq("slug", params.slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !story) {
    notFound();
  }

  const date = new Date(
    story.published_at || story.created_at
  ).toLocaleDateString("bn-BD", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main style={{
      maxWidth: 900,
      margin: "50px auto",
      padding: "20px",
      color: "#193329",
    }}>
      <Link href="/" style={{
        color: "#176044",
        textDecoration: "none",
      }}>
        ← প্রচ্ছদে ফিরে যান
      </Link>

      <p style={{
        color: "#176044",
        marginTop: 30,
        fontWeight: 600,
      }}>
        NEWS ORBIT · {story.category}
      </p>

      <h1 style={{
        fontSize: "clamp(30px, 5vw, 46px)",
        lineHeight: 1.5,
        margin: "20px 0",
      }}>
        {story.title_bn}
      </h1>

      <p style={{ color: "#718078" }}>
        প্রকাশিত: {date}
      </p>

      {story.image_url && (
        <img
          src={story.image_url}
          alt={story.title_bn}
          style={{
            width: "100%",
            maxHeight: 480,
            objectFit: "cover",
            margin: "25px 0",
          }}
        />
      )}

      <h3 style={{
        fontSize: 22,
        lineHeight: 1.8,
        fontWeight: 500,
      }}>
        {story.excerpt_bn}
      </h3>

      <article style={{
        fontSize: 19,
        lineHeight: 2,
        whiteSpace: "pre-wrap",
        marginTop: 30,
      }}>
        {story.body_bn}
      </article>

      <hr style={{ margin: "40px 0", borderColor: "#dce6df" }} />

      <Link href="/" style={{ color: "#176044" }}>
        NEWS ORBIT · SEE BEYOND THE HEADLINES.
      </Link>
    </main>
  );
}
