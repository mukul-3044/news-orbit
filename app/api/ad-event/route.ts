import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adEventSecret, verifyAdEventTicket } from "@/lib/ad-event-ticket";
import { isAdPlacement } from "@/lib/ad-types";
import { readBoundedJson } from "@/lib/bounded-json";
import { analyticsClientKey, analyticsRateLimited } from "@/lib/analytics-rate-limit";

export const runtime = "nodejs";
const maxBodyBytes = 2048;

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return NextResponse.json({ error: "Cross-site event rejected" }, { status: 403 });

  const secret = adEventSecret();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !url) return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });

  let payload: unknown;
  try { payload = await readBoundedJson(request, maxBodyBytes); }
  catch { return NextResponse.json({ error: "Invalid event" }, { status: 400 }); }
  if (!payload || typeof payload !== "object") return NextResponse.json({ error: "Invalid event" }, { status: 400 });

  const { token, event } = payload as Record<string, unknown>;
  const ticket = verifyAdEventTicket(token);
  if (!ticket || !isAdPlacement(ticket.placement) || (event !== "impression" && event !== "click"))
    return NextResponse.json({ error: "Invalid or expired ticket" }, { status: 400 });

  try {
    const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await supabase.rpc("nb_record_limited_ad_event", {
      p_client_key: analyticsClientKey(request.headers, secret),
      p_campaign_id: ticket.campaign,
      p_placement: ticket.placement,
      p_event_type: event,
      p_event_id: ticket.id,
    });
    if (error || typeof data !== "boolean") {
      console.error("Ad measurement failed:", error?.code ?? "invalid response");
      return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });
    }
    // Duplicate and expired campaign events are harmless no-ops in the database.
    if (!data) return analyticsRateLimited();
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });
  }
}
