"use client";

import { Languages } from "lucide-react";
import { useLanguage } from "./language-provider";

export function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage();
  const next = locale === "en" ? "he" : "en";
  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      aria-label={next === "he" ? "Change language to Hebrew" : "שינוי שפה לאנגלית"}
      title={next === "he" ? "עברית" : "English"}
      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface/70 px-2.5 text-xs font-bold text-current transition hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span lang={next} dir={next === "he" ? "rtl" : "ltr"}>
        {next === "he" ? "עברית" : "English"}
      </span>
    </button>
  );
}
