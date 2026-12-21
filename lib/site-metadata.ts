import type { Metadata } from "next";

export const SITE_URL = "https://www.newsbloombd.com";
export const SITE_NAME = "NEWSBLOOM BD";

export function publicPageMetadata(path: string, title: string, description: string): Metadata {
  const canonical = new URL(path, SITE_URL).href;
  const metadataTitle = title + " | " + SITE_NAME;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      locale: "bn_BD",
      siteName: SITE_NAME,
      title: metadataTitle,
      description,
      images: [{ url: "/newsbloom-bd-logo.png", alt: SITE_NAME }],
    },
    twitter: {
      card: "summary",
      title: metadataTitle,
      description,
      images: ["/newsbloom-bd-logo.png"],
    },
  };
}
