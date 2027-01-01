"use client";

import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  type JSX,
  type ReactNode,
} from "react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import {
  languageCookie,
  localeDirection,
  translate,
  type Locale,
} from "@/lib/i18n/locale";

type LanguageContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (text: string) => string;
};
const LanguageContext = createContext<LanguageContextValue>({
  locale: "en",
  setLocale: () => {},
  t: (text) => text,
});

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const [locale, setLanguage] = useState(initialLocale);
  const pathname = usePathname();
  // Keep internal admin workflows in their original language, including their forms.
  const publicLocale = pathname.startsWith("/admin") ? "en" : locale;
  useEffect(() => {
    document.documentElement.lang = publicLocale;
    document.documentElement.dir = localeDirection(publicLocale);
  }, [publicLocale]);
  const value = useMemo<LanguageContextValue>(
    () => ({
      locale: publicLocale,
      setLocale: (next) => {
        document.cookie =
          languageCookie +
          "=" +
          next +
          "; Path=/; Max-Age=31536000; SameSite=Lax" +
          (location.protocol === "https:" ? "; Secure" : "");
        setLanguage(next);
      },
      t: (text) => translate(text, publicLocale),
    }),
    [publicLocale],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

/** Text-only translation across server and client components without changing stored data. */
export function Tx({ text }: { text: ReactNode }) {
  const { t } = useLanguage();
  return typeof text === "string" ? t(text) : text;
}

/** Only localizes display attributes, never form values, identifiers or actions. */
export function LocalizedElement<T extends keyof JSX.IntrinsicElements>({
  as,
  ...props
}: { as: T } & JSX.IntrinsicElements[T]) {
  const { t } = useLanguage();
  const localized = { ...props } as Record<string, unknown>;
  for (const attr of ["aria-label", "placeholder", "title", "alt"]) {
    if (typeof localized[attr] === "string") localized[attr] = t(localized[attr]);
  }
  return createElement(as, localized);
}

export function LocalizedLink({
  "aria-label": ariaLabel,
  title,
  ...props
}: ComponentProps<typeof Link>) {
  const { t } = useLanguage();
  return (
    <Link
      {...props}
      aria-label={ariaLabel ? t(ariaLabel) : undefined}
      title={title ? t(title) : undefined}
    />
  );
}
