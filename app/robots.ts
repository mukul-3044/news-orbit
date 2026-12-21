import type { MetadataRoute } from "next";

const SITE_URL = "https://www.newsbloombd.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        // Allow crawlers to read the admin login page's noindex directive.
        "/api/",
      ],
    },
    sitemap: [
      `${SITE_URL}/sitemap.xml`,
      `${SITE_URL}/news-sitemap.xml`,
    ],
  };
}
