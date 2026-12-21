"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useLanguage } from "./LanguageProvider";
import { hasEnglishTranslation } from "@/lib/article-language";

type Story = {
  slug: string;
  title_en?: string | null;
  excerpt_bn?: string | null;
  excerpt_en?: string | null;
  body_en?: string | null;
  has_english_translation?: boolean;
};

type Props = Omit<ComponentProps<typeof Link>, "href"> & {
  story: Story;
  language?: "bn" | "en";
};

export default function ArticleLink({
  story,
  language,
  ...props
}: Props) {
  const { lang } = useLanguage();
  const activeLanguage = language || lang;

  const prefix =
    activeLanguage === "en" &&
    hasEnglishTranslation(story)
      ? "/en/news/"
      : "/news/";

  return (
    <Link
      {...props}
      href={`${prefix}${encodeURIComponent(story.slug)}`}
    />
  );
}
