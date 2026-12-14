import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const allowedSources = [
  "facebook",
  "whatsapp",
  "google",
  "direct",
  "other",
] as const;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const slug = body?.slug;
    const source = body?.source === undefined
      ? "direct"
      : body.source;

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

    if (
      typeof source !== "string" ||
      !(allowedSources as readonly string[]).includes(source)
    ) {
      return NextResponse.json(
        { error: "Invalid referral source" },
        { status: 400 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const secretKey = process.env.SUPABASE_SECRET_KEY;

    const supabase = url && secretKey
      ? createClient(url, secretKey, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        })
      : null;

    if (!supabase) {
      return NextResponse.json(
        { error: "Database unavailable" },
        { status: 503 }
      );
    }

    // Preserve existing article view tracking.
    const { error: viewError } = await supabase.rpc(
      "increment_story_view",
      { p_slug: slug.trim() }
    );

    if (viewError) {
      console.error("Article view tracking error:", viewError.message);

      return NextResponse.json(
        { error: "View tracking failed" },
        { status: 500 }
      );
    }

    // Record referral separately.
    const { error: referralError } = await supabase.rpc(
      "increment_story_referral",
      {
        p_slug: slug.trim(),
        p_source: source,
      }
    );

    if (referralError) {
      console.error(
        "Referral tracking error:",
        referralError.message
      );

      // Do not retry the article view and count it twice.
      return NextResponse.json({
        success: true,
        referralTracked: false,
      });
    }

    return NextResponse.json({
      success: true,
      referralTracked: true,
    });

  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}
