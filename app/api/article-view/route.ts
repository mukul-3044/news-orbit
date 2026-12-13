import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slug = body?.slug;

    if (
      typeof slug !== "string" ||
      !slug.trim() ||
      slug.length > 300
    ) {
      return NextResponse.json(
        { error: "Invalid article slug" },
        { status: 400 }
      );
    }

    const supabase = getSupabase();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database unavailable" },
        { status: 503 }
      );
    }

    const { error } = await supabase.rpc(
      "increment_story_view",
      { p_slug: slug.trim() }
    );

    if (error) {
      console.error("Article view tracking error:", error.message);

      return NextResponse.json(
        { error: "View tracking failed" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}
