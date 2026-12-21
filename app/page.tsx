import { toArticleSummary } from "@/lib/article-language";
import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { getPublicAds } from "@/lib/public-ads";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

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
  status: string;
  is_breaking: boolean;
  published_at: string | null;
  created_at: string;
};

export default async function HomePage() {
  try {
    const supabase = getSupabase();

    if (!supabase) {
      throw new Error("Supabase connection পাওয়া যায়নি।");
    }

    const adsPromise = getPublicAds(["homepage_top", "homepage_feed", "homepage_sidebar"]);

    const { data, error } = await supabase
      .from("stories")
      .select(
        "id,slug,title_bn,title_en,excerpt_bn,excerpt_en,body_en,category,image_url,status,is_breaking,published_at,created_at,is_sponsored"
      )
      .eq("status", "published")
      .order("published_at", {
        ascending: false,
        nullsFirst: false,
      })
      .order("created_at", { ascending: false })
      .limit(60);

    if (error) throw error;

    return <HomeClient initialStories={(data || []).map(toArticleSummary) as Story[]} initialAds={await adsPromise} />;
  } catch (error) {
    const message =
      error && typeof error === "object" && "message" in error
        ? String(error.message)
        : "News unavailable";

    return <HomeClient initialStories={[]} initialError={message} />;
  }
}
