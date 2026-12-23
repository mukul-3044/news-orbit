import { getRelatedStories } from "@/lib/article-data";
import { getPublicAds } from "@/lib/public-ads";
import type { PublicAds } from "@/lib/ad-types";
import PublicAdBanner from "../../ads/PublicAdBanner";
import ArticleLink from "../../ArticleLink";
import { SponsoredBadge } from "../../SponsoredContent";

export default async function ArticleDeferredExtras({
  category, slug, sponsored
}: {
  category: string;
  slug: string;
  sponsored: boolean;
}) {
  const adsPromise: Promise<PublicAds> = sponsored ? Promise.resolve({}) : getPublicAds(["article_top", "article_inline", "article_bottom"]);
  const [relatedStories, ads] = await Promise.all([
    getRelatedStories(category, slug),
    adsPromise
  ]);

  return (
    <>
      {!sponsored && <>
        <PublicAdBanner ad={ads.article_top} language="bn" />
        <PublicAdBanner ad={ads.article_inline} language="bn" />
        <PublicAdBanner ad={ads.article_bottom} language="bn" />
      </>}

      {relatedStories.length > 0 && (
        <section className="nb-related">
          <h2>সম্পর্কিত সংবাদ</h2>
          <div className="nb-related-grid">
            {relatedStories.map(item => (
              <ArticleLink key={item.id} story={item}
                language="bn" className="nb-related-card">
                {item.image_url
                  ? <img src={item.image_url} alt={item.title_bn} loading="lazy" />
                  : <div className="nb-related-placeholder">NEWSBLOOM BD</div>}
                <div className="nb-related-content">
                  <h3><SponsoredBadge sponsored={item.is_sponsored} language="bn" />{item.title_bn}</h3>
                </div>
              </ArticleLink>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
