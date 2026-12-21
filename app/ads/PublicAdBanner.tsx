"use client";

import { useEffect, useState } from "react";
import { safeHttpsUrl, type PublicAd } from "@/lib/ad-types";
import styles from "./public-ad-banner.module.css";

type Props = { ad?: PublicAd; language: "bn" | "en" };

function Banner({ ad, language }: { ad: PublicAd; language: "bn" | "en" }) {
  const [expired, setExpired] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!ad.ends_at) return;
    let timer: ReturnType<typeof setTimeout>;
    const checkExpiry = () => {
      const remaining = Date.parse(ad.ends_at as string) - Date.now();
      if (remaining <= 0) setExpired(true);
      else timer = setTimeout(checkExpiry, Math.min(remaining, 2147000000));
    };
    checkExpiry();
    return () => clearTimeout(timer);
  }, [ad.ends_at]);

  if (expired || failed) return null;
  const desktop = safeHttpsUrl(ad.image_url);
  const mobile = safeHttpsUrl(ad.mobile_image_url);
  const destination = safeHttpsUrl(ad.target_url);
  if (!desktop || !destination) return null;

  const label = language === "bn" ? "বিজ্ঞাপন" : "Advertisement";
  const variant = ad.placement === "homepage_top" ? styles.top :
    ad.placement === "homepage_sidebar" ? styles.sidebar :
    ad.placement === "article_top" ? styles.articleTop : styles.standard;
  return (
    <aside className={styles.slot + " " + variant} aria-label={label}
      data-ad-placement={ad.placement}>
      <span className={styles.label}>{label}</span>
      <a className={styles.link} href={destination} target="_blank"
        rel="sponsored nofollow noopener noreferrer">
        <picture className={styles.creative} key={fallback ? "desktop" : "responsive"}>
          {!fallback && mobile && <source media="(max-width: 767px)" srcSet={mobile} />}
          {/* Campaign image URLs can be external HTTPS or public Supabase assets. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={desktop} alt={ad.alt_text} referrerPolicy="no-referrer"
            loading={ad.placement === "homepage_top" ? "eager" : "lazy"}
            decoding="async" onError={() => {
              if (mobile && !fallback) setFallback(true);
              else setFailed(true);
            }} />
        </picture>
      </a>
    </aside>
  );
}

export default function PublicAdBanner({ ad, language }: Props) {
  if (!ad) return null;
  return <Banner key={[ad.id, ad.image_url, ad.mobile_image_url, ad.ends_at].join(":")}
    ad={ad} language={language} />;
}
