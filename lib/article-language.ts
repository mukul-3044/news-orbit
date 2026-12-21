type TranslatableArticle = {
  title_en?: string | null;
  excerpt_bn?: string | null;
  excerpt_en?: string | null;
  body_en?: string | null;
  has_english_translation?: boolean;
};

export function hasEnglishTranslation(
  story: TranslatableArticle
): boolean {
  if (typeof story.has_english_translation === "boolean") return story.has_english_translation;
  return Boolean(
    story.title_en?.trim() &&
    story.body_en?.trim() &&
    (
      !story.excerpt_bn?.trim() ||
      story.excerpt_en?.trim()
    )
  );
}


// List pages need translation readiness for links, not the entire translated article.
export function toArticleSummary<T extends TranslatableArticle>(story: T) {
  const { body_en: _body, ...summary } = story;
  return { ...summary, has_english_translation: hasEnglishTranslation(story) };
}
