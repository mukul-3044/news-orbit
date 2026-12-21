import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adEventSecret } from "@/lib/ad-event-ticket";
import { verifyViewTicket } from "@/lib/article-view-ticket";
import { readBoundedJson } from "@/lib/bounded-json";

export const runtime = "nodejs";
const allowedSources = ["facebook", "whatsapp", "google", "direct", "other"] as const;

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return NextResponse.json({ error: "Cross-site event rejected" }, { status: 403 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = adEventSecret();
  if (!url || !secret) return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });

  let payload: unknown;
  try { payload = await readBoundedJson(request, 4096); }
  catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (!payload || typeof payload !== "object")
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { token, source = "direct" } = payload as Record<string, unknown>;
  const ticket = verifyViewTicket(token);
  if (!ticket || typeof source !== "string" || !(allowedSources as readonly string[]).includes(source))
    return NextResponse.json({ error: "Invalid or expired view ticket" }, { status: 400 });

  try {
    const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await supabase.rpc("nb_record_article_view", {
      p_event_id: ticket.id,
      p_slug: ticket.slug,
      p_source: source,
      p_expires_at: new Date(ticket.exp).toISOString(),
    });
    if (error) {
      console.error("Article tracking failed:", error.code);
      return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });
    }
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });
  }
}
