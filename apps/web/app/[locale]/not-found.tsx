"use client";

import Link from "next/link";

import { useI18n } from "@/components/i18n/i18n-provider";

export default function NotFound() {
  const { locale, dictionary } = useI18n();
  const t = dictionary.states;
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="font-serif text-3xl">{t.notFoundTitle}</h1>
      <p className="mt-4 text-fg-muted">{t.notFoundDescription}</p>
      <Link
        href={`/${locale}`}
        className="mt-8 inline-block text-accent underline underline-offset-4"
      >
        {t.backHome}
      </Link>
    </main>
  );
}
