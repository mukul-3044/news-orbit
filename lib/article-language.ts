type TranslatableArticle = {
  title_en?: string | null;
  excerpt_bn?: string | null;
  excerpt_en?: string | null;
  body_en?: string | null;
};

export function hasEnglishTranslation(
  story: TranslatableArticle
): boolean {
  return Boolean(
    story.title_en?.trim() &&
    story.body_en?.trim() &&
    (
      !story.excerpt_bn?.trim() ||
      story.excerpt_en?.trim()
    )
  );
}
