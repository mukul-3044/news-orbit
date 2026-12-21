# NewsBloom BD SEO and performance changes

- Category, archive and informational pages now have distinct titles,
  descriptions and canonical URLs, using the existing public domain
  https://www.newsbloombd.com. Author list pagination has self-canonicals.
- Admin uses noindex/nofollow and Search uses noindex/follow. Admin is deliberately
  not disallowed in robots.txt so search crawlers can see its noindex metadata.
  This is not an authorization control: database roles and RLS remain the access
  boundary. API crawls remain disallowed.
- The sitemap carries actual article last-modified dates where present, plus
  reciprocal Bengali/English links only for sufficiently translated articles.
  Sponsored articles retain labels and use Article rather than NewsArticle JSON-LD.
- Header logos use the existing artwork through responsive next/image rendering
  and WebP optimization. No logo artwork or database changes are required.
- The homepage's ticking clock is a separate component so it no longer updates
  the entire newsroom each second. List pages remove full English article bodies
  before client rendering while retaining translation readiness; the existing
  Supabase queries still fetch that body to determine readiness.
- Per-request React cache shares article/author queries between rendering and
  metadata; no cross-request article caching is introduced.

## Verification after deployment
Check Home, Archive, a category, a translated and untranslated article, and an
author page in browser. Check English article card links. Inspect canonical and
robots metadata, and test category/search URLs with repeated query parameters.
Visit sitemap.xml and news-sitemap.xml and check the public domain. Check mobile
and desktop header logo fit and measure production Lighthouse/Core Web Vitals.
SEO indexation and real-user performance are not guaranteed by a successful build.
