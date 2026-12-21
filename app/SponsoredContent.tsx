"use client";

import { useLanguage } from "./LanguageProvider";
import { safeHttpsUrl } from "@/lib/ad-types";

type Language = "bn" | "en";
type BadgeProps = { sponsored?: boolean | null; language?: Language };

export function SponsoredBadge({ sponsored, language }: BadgeProps) {
  const { lang } = useLanguage();
  if (!sponsored) return null;
  return <span className="nb-sponsored-badge">{(language || lang) === "bn" ? "স্পনসর্ড কনটেন্ট" : "Sponsored"}</span>;
}

export function SponsorDisclosure({
  sponsored, sponsorName, sponsorUrl, language,
}: BadgeProps & { sponsorName?: string | null; sponsorUrl?: string | null }) {
  const { lang } = useLanguage();
  if (!sponsored) return null;
  const bn = (language || lang) === "bn";
  const url = safeHttpsUrl(sponsorUrl);
  return (
    <aside className="nb-sponsor-disclosure" aria-label={bn ? "স্পনসর্ড কনটেন্ট" : "Sponsored content disclosure"}>
      <strong>{bn ? "স্পনসর্ড কনটেন্ট · অর্থপ্রদত্ত" : "Sponsored content · Paid promotion"}</strong>
      <p>{bn ? "পৃষ্ঠপোষক: " : "Sponsored by: "}
        <b>{sponsorName?.trim() || (bn ? "স্পনসরের নাম" : "Sponsor name")}</b>
      </p>
      <p>{bn
        ? "এটি অর্থপ্রদত্ত কনটেন্ট; স্বাধীন সম্পাদকীয় সংবাদ হিসেবে উপস্থাপিত নয়।"
        : "This is paid content, not independent editorial reporting."}</p>
      {url && <a href={url} target="_blank" rel="sponsored nofollow noopener noreferrer">
        {bn ? "স্পনসরের ওয়েবসাইট ↗" : "Visit sponsor ↗"}
      </a>}
    </aside>
  );
}
