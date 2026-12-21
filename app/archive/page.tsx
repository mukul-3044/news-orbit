import { toArticleSummary } from "@/lib/article-language";
import { publicPageMetadata } from "@/lib/site-metadata";
import ArchiveClient from "./ArchiveClient";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export const metadata = publicPageMetadata("/archive", "সংবাদ আর্কাইভ | News Archive", "বিভাগ ও প্রকাশের তারিখ অনুযায়ী NEWSBLOOM BD-এর প্রকাশিত পুরোনো সংবাদ খুঁজুন।");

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

export default async function ArchivePage() {
  try {
    const supabase = getSupabase();

    if (!supabase) {
      throw new Error("Supabase connection পাওয়া যায়নি।");
    }

    const { data, error, count } = await supabase
      .from("stories")
      .select(
        "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,body_en,category,image_url,published_at,created_at,is_sponsored",
        { count: "exact" }
      )
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .range(0, 9);

    if (error) throw error;

    return (
      <ArchiveClient
        initialStories={(data || []).map(toArticleSummary) as Story[]}
        initialTotalCount={count || 0}
      />
    );
  } catch (error) {
    const message =
      error && typeof error === "object" && "message" in error
        ? String(error.message)
        : "Unable to load news.";

    return (
      <ArchiveClient
        initialStories={[]}
        initialTotalCount={0}
        initialError={message}
      />
    );
  }
}
