"use client";

import { useLanguage } from "./LanguageProvider";

const englishCategories: Record<string, string> = {
  national: "National",
  politics: "Politics",
  international: "World",
  world: "World",
  agriculture: "Agriculture & Rural Economy",
  fisheries: "Agriculture & Rural Economy",
  livestock: "Agriculture & Rural Economy",
  "agriculture-rural-economy": "Agriculture & Rural Economy",
  business: "Business",
  sports: "Sports",
  entertainment: "Entertainment",
  weather: "Weather",
  science: "Science & Technology",
  technology: "Science & Technology",
  editorial: "Editorial",
  jobs: "Careers",
  education: "Education",
};

export function LocalText({
  bn,
  en,
}: {
  bn: string;
  en?: string | null;
}) {
  const { lang } = useLanguage();
  return <>{lang === "en" ? en?.trim() || bn : bn}</>;
}

export function LocalDate({
  value,
}: {
  value: string | null;
}) {
  const { lang, t } = useLanguage();

  if (!value || Number.isNaN(new Date(value).getTime())) {
    return <>{t("তারিখ পাওয়া যায়নি", "Date unavailable")}</>;
  }

  return (
    <>
      {new Intl.DateTimeFormat(
        lang === "bn" ? "bn-BD" : "en-GB",
        {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "Asia/Dhaka",
        }
      ).format(new Date(value))}
    </>
  );
}

export function LocalNumber({
  value,
}: {
  value: number;
}) {
  const { lang } = useLanguage();

  return (
    <>
      {value.toLocaleString(
        lang === "bn" ? "bn-BD" : "en-GB"
      )}
    </>
  );
}

export function LocalCategory({
  value,
  bn,
}: {
  value: string;
  bn: string;
}) {
  return (
    <LocalText
      bn={bn}
      en={englishCategories[value] || value}
    />
  );
}

export function LanguageSwitch() {
  const { lang, setLang } = useLanguage();

  return (
    <div className="nb-global-language" aria-label="Language">
      <button
        type="button"
        aria-pressed={lang === "bn"}
        onClick={() => setLang("bn")}
      >
        বাংলা
      </button>

      <button
        type="button"
        aria-pressed={lang === "en"}
        onClick={() => setLang("en")}
      >
        English
      </button>
    </div>
  );
}
