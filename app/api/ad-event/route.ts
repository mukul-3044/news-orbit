import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adEventSecret, verifyAdEventTicket } from "@/lib/ad-event-ticket";
import { isAdPlacement } from "@/lib/ad-types";

export const runtime = "nodejs";
const maxBodyBytes = 2048;

async function readBody(request: Request): Promise<unknown> {
  // Bound the actual streamed body rather than trusting Content-Length alone.
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const bytes = new Uint8Array(maxBodyBytes);
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > bytes.length) {
        await reader.cancel();
        throw new Error("Body too large");
      }
      bytes.set(value, offset);
      offset += value.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset)));
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return NextResponse.json({ error: "Cross-site event rejected" }, { status: 403 });

  const secret = adEventSecret();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !url) return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });

  let payload: unknown;
  try { payload = await readBody(request); }
  catch { return NextResponse.json({ error: "Invalid event" }, { status: 400 }); }
  if (!payload || typeof payload !== "object") return NextResponse.json({ error: "Invalid event" }, { status: 400 });

  const { token, event } = payload as Record<string, unknown>;
  const ticket = verifyAdEventTicket(token);
  if (!ticket || !isAdPlacement(ticket.placement) || (event !== "impression" && event !== "click"))
    return NextResponse.json({ error: "Invalid or expired ticket" }, { status: 400 });

  try {
    const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await supabase.rpc("nb_record_ad_event", {
      p_campaign_id: ticket.campaign,
      p_placement: ticket.placement,
      p_event_type: event,
      p_event_id: ticket.id,
    });
    if (error) {
      console.error("Ad measurement failed:", error.code);
      return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });
    }
    // Duplicate and expired campaign events are harmless no-ops in the database.
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Tracking unavailable" }, { status: 503 });
  }
}
