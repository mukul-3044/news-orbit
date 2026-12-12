"use client";

import { useLanguage } from "../LanguageProvider";
import { LocalCategory } from "../Bilingual";

export default function SearchFields({
  query,
  selectedCategory,
  categories,
}: {
  query: string;
  selectedCategory: string;
  categories: { label: string; value: string }[];
}) {
  const { t } = useLanguage();

  return (
    <form action="/search" method="get" className="search-form">
      <input
        type="search"
        name="q"
        defaultValue={query}
        placeholder={t(
          "যে সংবাদটি খুঁজছেন লিখুন...",
          "Search for news..."
        )}
        aria-label={t("সংবাদ খুঁজুন", "Search news")}
        required
      />

      <select
        name="category"
        defaultValue={selectedCategory}
        aria-label={t("বিভাগ নির্বাচন করুন", "Select category")}
      >
        {categories.map(item => (
          <option
            key={item.value || "all"}
            value={item.value}
          >
            {item.value ? (
              <LocalCategory
                value={item.value}
                bn={item.label}
              />
            ) : t("সব বিভাগ", "All Categories")}
          </option>
        ))}
      </select>

      <button type="submit">
        {t("সার্চ করুন", "Search")}
      </button>
    </form>
  );
}
