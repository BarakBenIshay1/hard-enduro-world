import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { LanguageProvider } from "@/components/i18n/language-provider";
import { languageCookie, localeDirection, resolveLocale } from "@/lib/i18n/locale";
import { PageTransition } from "@/components/page-transition";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { siteConfig } from "@/config/site";
import { hasLiveRaceEvent } from "@/db/navigation";
import { getPublicAdminShortcutForRequest } from "@/lib/admin/public-shortcut";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "Hard Enduro World",
    template: "%s | Hard Enduro World",
  },
  description:
    "A production-grade knowledge base for Hard Enduro World Championship seasons, events, riders, motorcycles, results, timing, and records.",
  openGraph: {
    title: "Hard Enduro World",
    description: "The definitive Hard Enduro World Championship data platform.",
    type: "website",
    url: siteConfig.url,
    siteName: "Hard Enduro World",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hard Enduro World",
    description: "The definitive Hard Enduro World Championship data platform.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [hasLiveRace, adminShortcut, cookieStore, headerStore] = await Promise.all([
    hasLiveRaceEvent(),
    getPublicAdminShortcutForRequest(),
    cookies(),
    headers(),
  ]);

  const locale = resolveLocale(cookieStore.get(languageCookie)?.value);
  const documentLocale = headerStore.get("x-admin-request-url") ? "en" : locale;
  return (
    <html
      lang={documentLocale}
      dir={localeDirection(documentLocale)}
      suppressHydrationWarning
    >
      <body className="font-sans">
        <ThemeProvider>
          <LanguageProvider initialLocale={locale}>
            <SiteHeader hasLiveRace={hasLiveRace} adminShortcut={adminShortcut} />
            <PageTransition>{children}</PageTransition>
            <SiteFooter />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
