import assert from "node:assert/strict";
import { test } from "node:test";
import { hasEnglishTranslation, toArticleSummary } from "../lib/article-language.ts";

test("article summaries preserve English readiness without sending full translated body", () => {
  const full = {
    slug: "test-story", title_en: "English headline",
    excerpt_bn: "বাংলা সারাংশ", excerpt_en: "English summary",
    body_en: "A long English body",
  };
  const brief = toArticleSummary(full);
  assert.equal("body_en" in brief, false);
  assert.equal(brief.slug, full.slug);
  assert.equal(hasEnglishTranslation(brief), true);
  const incomplete = toArticleSummary({ ...full, body_en: "" });
  assert.equal(hasEnglishTranslation(incomplete), false);
  assert.equal(hasEnglishTranslation(toArticleSummary({ ...full, excerpt_en: "" })), false);
  assert.equal(hasEnglishTranslation(toArticleSummary({ ...full, excerpt_bn: "", excerpt_en: "" })), true);
});
