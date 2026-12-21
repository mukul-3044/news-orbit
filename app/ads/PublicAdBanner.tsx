"use client";

import { useEffect, useRef, useState } from "react";
import { safeHttpsUrl, type PublicAd } from "@/lib/ad-types";
import styles from "./public-ad-banner.module.css";

type Props = { ad?: PublicAd; language: "bn" | "en" };
type AdEvent = "impression" | "click";

// Tracking is best effort and must never block navigation or banner rendering.
function trackEvent(token: string, event: AdEvent) {
  const send = () => fetch("/api/ad-event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, event }),
    keepalive: true,
    cache: "no-store",
  });
  // One retry for temporary failures; database uniqueness makes retry safe.
  void send().then(response => {
    if (response.status >= 500) window.setTimeout(() => { void send().catch(() => {}); }, 900);
  }).catch(() => {
    window.setTimeout(() => { void send().catch(() => {}); }, 900);
  });
}

function Banner({ ad, language }: { ad: PublicAd; language: "bn" | "en" }) {
  const [expired, setExpired] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [failed, setFailed] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const impressionSent = useRef(false);
  const clickSent = useRef(false);

  // Handle images that completed before React attached its onLoad listener.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth > 0) setImageReady(true);
  }, [fallback]);

  useEffect(() => {
    const ticket = ad.event_ticket;
    const image = imageRef.current;
    if (!ticket || !image || !imageReady || expired || failed || impressionSent.current ||
      typeof IntersectionObserver === "undefined") return;

    let visible = false;
    let timer: number | undefined;
    const clear = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };
    const check = () => {
      if (!visible || document.visibilityState !== "visible" || impressionSent.current) {
        clear();
        return;
      }
      if (timer !== undefined) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        if (visible && document.visibilityState === "visible" && image.complete &&
          image.naturalWidth > 0 && !impressionSent.current) {
          impressionSent.current = true;
          trackEvent(ticket, "impression");
        }
      }, 1000);
    };
    const observer = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.5);
      check();
    }, { threshold: [0, 0.5] });
    observer.observe(image);
    document.addEventListener("visibilitychange", check);
    return () => {
      clear();
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
    };
  }, [ad.event_ticket, imageReady, expired, failed, fallback]);

  function recordClick() {
    if (!ad.event_ticket || clickSent.current) return;
    clickSent.current = true;
    trackEvent(ad.event_ticket, "click");
  }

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
        rel="sponsored nofollow noopener noreferrer"
        onClick={recordClick} onAuxClick={event => { if (event.button === 1) recordClick(); }}>
        <picture className={styles.creative} key={fallback ? "desktop" : "responsive"}>
          {!fallback && mobile && <source media="(max-width: 767px)" srcSet={mobile} />}
          {/* Campaign image URLs can be external HTTPS or public Supabase assets. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imageRef} src={desktop} alt={ad.alt_text} referrerPolicy="no-referrer"
            loading={ad.placement === "homepage_top" ? "eager" : "lazy"}
            decoding="async" onLoad={() => setImageReady(true)} onError={() => {
              setImageReady(false);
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
  return <Banner key={[ad.id, ad.image_url, ad.mobile_image_url, ad.ends_at, ad.event_ticket].join(":")}
    ad={ad} language={language} />;
}
