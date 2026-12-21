export const adPlacements = [
  "homepage_top", "homepage_feed", "homepage_sidebar",
  "article_top", "article_inline", "article_bottom",
] as const;
export type AdPlacement = typeof adPlacements[number];

export type PublicAd = {
  id: string;
  placement: AdPlacement;
  image_url: string;
  mobile_image_url: string | null;
  target_url: string;
  alt_text: string;
  ends_at: string | null;
  event_ticket?: string | null;
};
export type PublicAds = Partial<Record<AdPlacement, PublicAd>>;

export function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && url.href.length <= 2048 ? url.href : null;
  } catch {
    return null;
  }
}

export function isAdPlacement(value: unknown): value is AdPlacement {
  return typeof value === "string" && (adPlacements as readonly string[]).includes(value);
}
