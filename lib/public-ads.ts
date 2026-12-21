import { issueAdEventTicket } from "./ad-event-ticket";
import { getSupabase } from "./supabase";
import { isAdPlacement, safeHttpsUrl, type AdPlacement, type PublicAds } from "./ad-types";

// Ads are optional: a database/network failure must never stop news from loading.
export async function getPublicAds(placements: AdPlacement[]): Promise<PublicAds> {
  if (placements.length === 0) return {};
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 2000);
  try {
    const supabase = getSupabase();
    if (!supabase) return {};
    const { data, error } = await supabase.rpc("nb_public_ad_campaigns", {
      p_placements: placements,
    }).abortSignal(abort.signal);
    if (error || !Array.isArray(data)) return {};

    const ads: PublicAds = {};
    for (const candidate of data as unknown[]) {
      if (!candidate || typeof candidate !== "object") continue;
      const value = candidate as Record<string, unknown>;
      if (!isAdPlacement(value.placement) || !placements.includes(value.placement)) continue;
      if (typeof value.id !== "string" || typeof value.alt_text !== "string") continue;
      const imageUrl = safeHttpsUrl(value.image_url);
      const targetUrl = safeHttpsUrl(value.target_url);
      if (!imageUrl || !targetUrl || !value.alt_text.trim()) continue;
      const endsAt = value.ends_at;
      if (endsAt !== null && (typeof endsAt !== "string" || !Number.isFinite(Date.parse(endsAt)) || Date.parse(endsAt) <= Date.now())) continue;
      ads[value.placement] = {
        id: value.id, placement: value.placement,
        image_url: imageUrl, mobile_image_url: safeHttpsUrl(value.mobile_image_url),
        target_url: targetUrl, alt_text: value.alt_text.trim().slice(0, 160),
        ends_at: endsAt,
        event_ticket: issueAdEventTicket(value.id, value.placement, endsAt),
      };
    }
    return ads;
  } catch {
    return {};
  } finally {
    clearTimeout(timer);
  }
}
